import { supabase, isSupabaseConfigured, supabaseUrl, supabaseAnonKey } from '../lib/supabase';
import type { Database } from '../types/database';
import type { Report, User } from '../App';

export interface SubmitReportInput {
  title: string;
  description: string;
  imageUrl: string;
  imageFile?: File | null;
  district: string;
  ward: string;
  street: string;
  coordinates: { lat: number; lng: number };
  aiTag: string;
  aiConfidence: number;
  severity: number;
  type: string;
  priority?: 'high' | 'medium' | 'low';
  aiDepartment?: string;
}

export const getDepartmentName = (issueType: string): string => {
  const departments: Record<string, string> = {
    road: 'Public Works Department',
    garbage: 'Waste Management Department',
    streetlight: 'Electrical Department',
    water: 'Water Supply Department',
    drainage: 'Drainage Department',
  };
  return departments[issueType?.toLowerCase()] || 'Municipal Corporation';
};

/**
 * Fetches all real complaints from the Supabase `reports` table.
 * Returns an empty array if no reports exist or Supabase is not configured.
 */
export async function fetchReports(district?: string): Promise<Report[]> {
  if (!isSupabaseConfigured) {
    return [];
  }

  let query = supabase
    .from('reports')
    .select('*')
    .order('created_at', { ascending: false });

  if (district) {
    query = query.eq('district', district);
  }

  const { data, error } = await query;

  if (error) {
    console.error('[Supabase SELECT reports Error]:', error);
    throw new Error(error.message || 'Failed to fetch reports from Supabase.');
  }

  if (!data || data.length === 0) {
    return [];
  }

  return data.map((item) => ({
    id: item.id,
    title: item.title,
    description: item.description || '',
    imageUrl: item.image_url || '',
    media: item.image_url
      ? [
          {
            id: `${item.id}-img`,
            type: 'image',
            url: item.image_url,
          },
        ]
      : [],
    district: item.district,
    ward: item.ward || 'Ward 1',
    street: item.street || 'Current Location',
    coordinates: {
      lat: item.lat ?? 26.7271,
      lng: item.lng ?? 88.3953,
    },
    distance: 0.1,
    timestamp: new Date(item.created_at),
    aiTag: item.ai_tag || 'Civic Issue',
    aiConfidence: item.ai_confidence || 90,
    status: item.status,
    upvotes: item.upvote_count || 0,
    comments: [],
    severity: item.severity,
    type: item.type || 'other',
    userId: item.user_id || 'current-user',
    hasUserUpvoted: false,
    priority: item.priority,
  }));
}

/**
 * Submits a new citizen complaint.
 * 1. Uploads user-selected image to Supabase Storage bucket 'report-images'.
 * 2. Inserts report row with public image URL into Supabase `reports` table.
 */
export async function submitComplaint(
  reportInput: SubmitReportInput,
  user: User
): Promise<Report> {
  // 1. Validate required fields
  if (!reportInput.title || reportInput.title.trim() === '') {
    throw new Error('Complaint title is required.');
  }
  if (!reportInput.type || reportInput.type.trim() === '') {
    throw new Error('Please select an issue type.');
  }
  if (!reportInput.imageUrl && !reportInput.imageFile) {
    throw new Error('Photo proof is required.');
  }
  if (!reportInput.district) {
    throw new Error('District location is required.');
  }

  const severityValue = Math.min(Math.max(Number(reportInput.severity) || 5, 1), 10);
  const priorityValue: 'high' | 'medium' | 'low' =
    reportInput.priority === 'high' || reportInput.priority === 'low'
      ? reportInput.priority
      : 'medium';

  const department =
    reportInput.aiDepartment || getDepartmentName(reportInput.type);

  // 2. If Supabase is configured and user is online, perform real storage upload & database INSERT
  if (isSupabaseConfigured && user?.isOnline !== false) {
    // Get current auth session if available
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    const session = sessionData?.session;
    const currentUserId = session?.user?.id || null;
    const currentUserName =
      session?.user?.user_metadata?.display_name ||
      session?.user?.user_metadata?.full_name ||
      (session?.user?.email ? session.user.email.split('@')[0] : 'Citizen');

    console.group('🔍 [Supabase Storage & Report Diagnostics]');
    console.log('Timestamp:', new Date().toISOString());
    console.log('Supabase Endpoint:', supabaseUrl);
    console.log('Auth Session Status:', session ? `Authenticated (UID: ${currentUserId})` : 'Anonymous / No active session');
    if (sessionError) console.warn('Auth Session Error:', sessionError);

    let finalImageUrl = reportInput.imageUrl;

    // Handle real file upload to Supabase Storage bucket 'report-images'
    if (reportInput.imageFile) {
      const file = reportInput.imageFile;
      const isRealFile = Boolean(file && typeof file === 'object' && 'size' in file && 'type' in file);

      console.log('File Inspection:', {
        isRealFile,
        name: file.name || 'unnamed',
        type: file.type || 'unknown',
        sizeBytes: file.size,
        sizeMB: (file.size / (1024 * 1024)).toFixed(2) + ' MB',
      });

      if (!isRealFile || file.size === 0) {
        console.groupEnd();
        throw new Error('Invalid image file: selected file is empty or corrupted.');
      }

      if (file.size > 10 * 1024 * 1024) {
        console.groupEnd();
        throw new Error('Image exceeds 10MB limit configured for the report-images bucket.');
      }

      const fileExt = (file.name ? file.name.split('.').pop() || 'jpg' : 'jpg')
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '') || 'jpg';
      const fileName = `${Date.now()}_${Math.random().toString(36).slice(2, 9)}.${fileExt}`;
      const filePath = currentUserId ? `${currentUserId}/${fileName}` : `reports/${fileName}`;

      // Resolve valid MIME type for the storage bucket
      let contentType = file.type;
      if (!contentType || contentType === 'application/octet-stream') {
        if (fileExt === 'png') contentType = 'image/png';
        else if (fileExt === 'webp') contentType = 'image/webp';
        else if (fileExt === 'gif') contentType = 'image/gif';
        else if (fileExt === 'heic') contentType = 'image/heic';
        else contentType = 'image/jpeg';
      }

      const targetEndpoint = `${supabaseUrl}/storage/v1/object/report-images/${filePath}`;

      console.log('Storage Upload Target:', {
        bucket: 'report-images',
        filePath,
        contentType,
        targetEndpoint,
      });

      // Read file into memory as Blob to prevent file stream issues
      const fileBuffer = await file.arrayBuffer();
      const fileBlob = new Blob([fileBuffer], { type: contentType });

      let uploadedPath: string | null = null;

      // 1. Primary upload using Supabase JS client
      console.log('Initiating upload via supabase.storage.from("report-images").upload()...');
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('report-images')
        .upload(filePath, fileBlob, {
          contentType,
          cacheControl: '3600',
          upsert: false,
        });

      console.log('Supabase JS SDK Response:', {
        data: uploadData,
        error: uploadError
          ? {
              name: uploadError.name,
              message: uploadError.message,
              stack: uploadError.stack,
            }
          : null,
      });

      if (uploadData?.path) {
        uploadedPath = uploadData.path;
      } else {
        const primaryErrorMsg = uploadError?.message || 'Failed to fetch';
        console.warn('Primary SDK upload failed, attempting direct HTTP request for raw error diagnostics...');

        // 2. Direct HTTP upload to obtain underlying Supabase response if JS client failed with network error
        const token = session?.access_token || supabaseAnonKey;

        try {
          const directRes = await fetch(targetEndpoint, {
            method: 'POST',
            headers: {
              'apikey': supabaseAnonKey,
              'Authorization': `Bearer ${token}`,
              'Content-Type': contentType,
              'cache-control': 'max-age=3600',
              'x-upsert': 'false',
            },
            body: fileBlob,
          });

          console.log('Direct HTTP Response Status:', directRes.status, directRes.statusText);

          if (directRes.ok) {
            uploadedPath = filePath;
          } else {
            const errText = await directRes.text();
            console.error('Direct HTTP Error Body:', errText);
            let parsedError = primaryErrorMsg;
            try {
              const errJson = JSON.parse(errText);
              parsedError = errJson.message || errJson.error || errText;
            } catch {
              parsedError = errText || primaryErrorMsg;
            }

            // Identify root cause category
            if (directRes.status === 401 || directRes.status === 403) {
              parsedError = `Storage RLS permission denied (HTTP ${directRes.status}): Ensure the 'report-images' bucket allows INSERT for the current role. Details: ${parsedError}`;
            } else if (directRes.status === 413) {
              parsedError = `File exceeds max upload size limit of 10MB (HTTP 413).`;
            }

            console.groupEnd();
            throw new Error(`Failed to upload photo to Supabase Storage ('report-images' bucket): ${parsedError}`);
          }
        } catch (directErr: any) {
          console.error('Direct HTTP Upload Exception:', directErr);
          console.groupEnd();

          let diagnosticNote = '';
          if (
            supabaseUrl.includes('your-project-ref') ||
            supabaseUrl.includes('placeholder') ||
            !supabaseUrl.startsWith('http')
          ) {
            diagnosticNote = ' (Cause: Supabase URL is still set to placeholder. Please set your real Supabase credentials).';
          } else if (directErr?.message?.toLowerCase().includes('failed to fetch')) {
            diagnosticNote = ` (Cause: Network connection failed to reach "${supabaseUrl}". Check internet connectivity, CORS, or Supabase project status).`;
          }

          const finalErrMsg = directErr?.message?.includes('Failed to upload photo to Supabase Storage')
            ? directErr.message
            : `Failed to upload photo to Supabase Storage ('report-images' bucket): ${primaryErrorMsg}${diagnosticNote}`;
          throw new Error(finalErrMsg);
        }
      }

      console.groupEnd();

      if (!uploadedPath) {
        throw new Error("Failed to upload photo to Supabase Storage ('report-images' bucket): No path returned.");
      }

      const { data: publicUrlData } = supabase.storage
        .from('report-images')
        .getPublicUrl(uploadedPath);

      if (!publicUrlData || !publicUrlData.publicUrl) {
        throw new Error('Could not retrieve public URL for uploaded photo from Supabase Storage.');
      }

      finalImageUrl = publicUrlData.publicUrl;
    } else if (finalImageUrl.startsWith('blob:')) {
      console.groupEnd();
      throw new Error(
        'Browser-local blob URL cannot be stored in the database without file upload. Please re-select the image.'
      );
    }

    // Map UI form fields directly to Supabase `reports` table schema
    const insertPayload: Database['public']['Tables']['reports']['Insert'] = {
      title: reportInput.title.trim(),
      description: reportInput.description ? reportInput.description.trim() : null,
      image_url: finalImageUrl,
      voice_url: null,
      district: reportInput.district || 'Siliguri',
      ward: reportInput.ward || null,
      street: reportInput.street || null,
      lat: reportInput.coordinates?.lat ?? null,
      lng: reportInput.coordinates?.lng ?? null,
      ai_tag: reportInput.aiTag || null,
      ai_confidence: Math.round(reportInput.aiConfidence) || null,
      ai_department: department,
      status: 'pending',
      type: reportInput.type,
      priority: priorityValue,
      severity: severityValue,
      user_id: currentUserId,
      user_name: currentUserName,
    };

    const { data, error } = await supabase
      .from('reports')
      .insert(insertPayload)
      .select()
      .single();

    if (error) {
      console.error('[Supabase INSERT Error in reports table]:', error);
      // Provide clear diagnostic messages for RLS and network issues
      if (
        error.code === '42501' ||
        error.message?.toLowerCase().includes('row-level security') ||
        error.message?.toLowerCase().includes('permission denied')
      ) {
        throw new Error(
          'Supabase RLS policy check failed: You must be logged in to submit a complaint (or public insert policy is required).'
        );
      }
      throw new Error(error.message || 'Database error while submitting report.');
    }

    if (!data) {
      throw new Error('No data returned from Supabase after report creation.');
    }

    // Convert returned database row back to frontend Report model
    const savedReport: Report = {
      id: data.id,
      title: data.title,
      description: data.description || '',
      imageUrl: data.image_url || finalImageUrl,
      media: [
        {
          id: `${data.id}-img`,
          type: 'image',
          url: data.image_url || finalImageUrl,
        },
      ],
      district: data.district,
      ward: data.ward || 'Ward 1',
      street: data.street || 'Current Location',
      coordinates: {
        lat: data.lat ?? reportInput.coordinates.lat,
        lng: data.lng ?? reportInput.coordinates.lng,
      },
      distance: 0.1,
      timestamp: new Date(data.created_at),
      aiTag: data.ai_tag || 'Civic Issue',
      aiConfidence: data.ai_confidence || 90,
      status: data.status,
      upvotes: data.upvote_count || 0,
      comments: [],
      severity: data.severity,
      type: data.type || reportInput.type,
      userId: data.user_id || 'current-user',
      hasUserUpvoted: false,
      priority: data.priority,
    };

    return savedReport;
  }

  // 3. Fallback for unconfigured or offline state
  if (!isSupabaseConfigured) {
    throw new Error(
      'Supabase database and storage are not configured. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
    );
  }

  const fallbackReport: Report = {
    ...reportInput,
    id: `local-${Date.now().toString()}`,
    timestamp: new Date(),
    upvotes: 0,
    comments: [],
    distance: 0.1,
    hasUserUpvoted: false,
    priority: priorityValue,
    severity: severityValue,
    userId: 'current-user',
    status: 'pending',
  };

  return fallbackReport;
}
