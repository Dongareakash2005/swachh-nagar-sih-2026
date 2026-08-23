import { supabase, isSupabaseConfigured, supabaseUrl, supabaseAnonKey } from '../lib/supabase';
import type { Database } from '../types/database';
import type { Report, User } from '../App';

export interface SubmitReportInput {
  title: string;
  description: string;
  imageUrl: string;
  imageFile?: File | null;
  voiceUrl?: string | null;
  voiceFile?: File | Blob | null;
  transcript?: string | null;
  aiSummary?: string | null;
  aiCategory?: string | null;
  aiPriority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' | 'high' | 'medium' | 'low';
  recommendedDepartment?: string | null;
  reason?: string | null;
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

/**
 * Uploads citizen recorded voice audio to Supabase Storage bucket 'voice-notes'.
 * Returns public URL and storage path.
 */
export async function uploadVoiceAudioToStorage(
  voiceBlob: Blob | File,
  userId?: string
): Promise<{ publicUrl: string; path: string }> {
  if (!isSupabaseConfigured) {
    const localUrl = URL.createObjectURL(voiceBlob);
    return { publicUrl: localUrl, path: `local/${Date.now()}_voice.webm` };
  }

  try {
    const voiceExt = voiceBlob.type?.includes('mp4')
      ? 'mp4'
      : voiceBlob.type?.includes('ogg')
      ? 'ogg'
      : 'webm';
    const voiceFileName = `${Date.now()}_voice_${Math.random().toString(36).slice(2, 9)}.${voiceExt}`;
    const voiceFilePath = userId ? `${userId}/${voiceFileName}` : `reports/${voiceFileName}`;
    const voiceContentType = voiceBlob.type || 'audio/webm';

    const { data, error } = await supabase.storage
      .from('voice-notes')
      .upload(voiceFilePath, voiceBlob, {
        contentType: voiceContentType,
        cacheControl: '3600',
        upsert: false,
      });

    if (error) {
      console.warn('[Supabase Storage Voice Upload Warning]:', error);
      const localUrl = URL.createObjectURL(voiceBlob);
      return { publicUrl: localUrl, path: voiceFilePath };
    }

    const { data: publicUrlData } = supabase.storage
      .from('voice-notes')
      .getPublicUrl(data.path);

    return {
      publicUrl: publicUrlData?.publicUrl || URL.createObjectURL(voiceBlob),
      path: data.path,
    };
  } catch (err) {
    console.warn('[Supabase Storage Voice Upload Exception]:', err);
    const localUrl = URL.createObjectURL(voiceBlob);
    return { publicUrl: localUrl, path: `fallback/${Date.now()}_voice.webm` };
  }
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

const INITIAL_PROTOTYPE_REPORTS: Report[] = [
  {
    id: 'proto-1',
    title: 'Overflowing Waste Bin near Wadala Station',
    description: 'Garbage has not been cleared for 3 days and is spilling onto the pedestrian sidewalk near Station Road.',
    imageUrl: 'https://images.unsplash.com/photo-1605600659908-0ef719419d41?w=800&auto=format&fit=crop&q=60',
    media: [
      {
        id: 'proto-1-img',
        type: 'image',
        url: 'https://images.unsplash.com/photo-1605600659908-0ef719419d41?w=800&auto=format&fit=crop&q=60',
      },
    ],
    district: 'Wadala, Mumbai',
    ward: 'Ward F-North',
    street: 'Station Road, Wadala West',
    coordinates: { lat: 19.0182, lng: 72.8485 },
    distance: 0.2,
    timestamp: new Date(Date.now() - 3600 * 1000 * 4),
    aiTag: 'Garbage Overflow',
    aiConfidence: 94,
    status: 'submitted',
    upvotes: 18,
    comments: [
      {
        id: 'c1',
        text: 'Noticed this morning as well. Foul smell spreading.',
        timestamp: new Date(Date.now() - 3600 * 1000 * 2),
        author: 'Ramesh Sen',
      },
    ],
    severity: 6,
    type: 'garbage',
    userId: 'proto-user-1',
    hasUserUpvoted: false,
    priority: 'medium',
  },
  {
    id: 'proto-2',
    title: 'Deep Pothole on Katrak Road Junction',
    description: 'Large crater on the road causing two-wheelers to slip and slowing down junction traffic.',
    imageUrl: 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=800&auto=format&fit=crop&q=60',
    media: [
      {
        id: 'proto-2-img',
        type: 'image',
        url: 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=800&auto=format&fit=crop&q=60',
      },
    ],
    district: 'Wadala, Mumbai',
    ward: 'Ward F-North',
    street: 'Katrak Road, Near Wadala Bridge',
    coordinates: { lat: 19.0195, lng: 72.8512 },
    distance: 0.8,
    timestamp: new Date(Date.now() - 3600 * 1000 * 12),
    aiTag: 'Pothole / Road Damage',
    aiConfidence: 97,
    status: 'pending',
    upvotes: 32,
    comments: [],
    severity: 8,
    type: 'road',
    userId: 'proto-user-2',
    hasUserUpvoted: false,
    priority: 'high',
  },
  {
    id: 'proto-3',
    title: 'Street Light Outage near Five Gardens',
    description: '3 consecutive pole lamps are non-functional creating a pitch dark corridor at night.',
    imageUrl: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=800&auto=format&fit=crop&q=60',
    media: [
      {
        id: 'proto-3-img',
        type: 'image',
        url: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=800&auto=format&fit=crop&q=60',
      },
    ],
    district: 'Wadala, Mumbai',
    ward: 'Ward F-North',
    street: 'Five Gardens Perimeter Road, Matunga/Wadala',
    coordinates: { lat: 19.0221, lng: 72.8530 },
    distance: 0.5,
    timestamp: new Date(Date.now() - 3600 * 1000 * 26),
    aiTag: 'Streetlight Broken',
    aiConfidence: 91,
    status: 'acknowledged',
    upvotes: 11,
    comments: [],
    severity: 5,
    type: 'streetlight',
    userId: 'proto-user-3',
    hasUserUpvoted: false,
    priority: 'medium',
  },
  {
    id: 'proto-4',
    title: 'Clogged Monsoon Drain Overflow near R.A. Kidwai Road',
    description: 'Drain blocked with plastic waste causing dirty water to back up onto the main road.',
    imageUrl: 'https://images.unsplash.com/photo-1541888946425-d0fbb18f15f6?w=800&auto=format&fit=crop&q=60',
    media: [
      {
        id: 'proto-4-img',
        type: 'image',
        url: 'https://images.unsplash.com/photo-1541888946425-d0fbb18f15f6?w=800&auto=format&fit=crop&q=60',
      },
    ],
    district: 'Wadala, Mumbai',
    ward: 'Ward F-South',
    street: 'R.A. Kidwai Marg, Wadala',
    coordinates: { lat: 19.0145, lng: 72.8452 },
    distance: 1.1,
    timestamp: new Date(Date.now() - 3600 * 1000 * 48),
    aiTag: 'Drainage Hazard',
    aiConfidence: 96,
    status: 'resolved',
    upvotes: 45,
    comments: [],
    severity: 9,
    type: 'drainage',
    userId: 'proto-user-4',
    hasUserUpvoted: false,
    priority: 'high',
  }
];

function getLocalReports(): Report[] {
  try {
    const raw = localStorage.getItem('swachh_nagar_reports');
    if (raw) {
      const parsed = JSON.parse(raw);
      return parsed.map((r: any) => ({
        ...r,
        timestamp: new Date(r.timestamp),
      }));
    }
  } catch (e) {
    console.warn('Could not parse local reports from localStorage', e);
  }
  return INITIAL_PROTOTYPE_REPORTS;
}

function saveLocalReports(reports: Report[]): void {
  try {
    localStorage.setItem('swachh_nagar_reports', JSON.stringify(reports));
  } catch (e) {
    console.warn('Could not save reports to localStorage', e);
  }
}

export function mapSupabaseReportToAppReport(item: any): Report {
  return {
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
    district: item.district || 'Wadala, Mumbai',
    ward: item.ward || 'Ward F-North',
    street: item.street || 'Current Location',
    coordinates: {
      lat: item.lat ?? 19.0178,
      lng: item.lng ?? 72.8478,
    },
    distance: 0.1,
    timestamp: new Date(item.created_at),
    aiTag: item.ai_tag || 'Civic Issue',
    aiConfidence: item.ai_confidence || 90,
    aiDepartment: item.ai_department || null,
    status: item.status,
    voiceUrl: item.voice_url || null,
    upvotes: item.upvote_count || 0,
    comments: [],
    severity: item.severity || 5,
    type: item.type || 'other',
    userId: item.user_id || undefined,
    hasUserUpvoted: false,
    priority: item.priority || 'medium',
  };
}

/**
 * Fetches all real complaints from the Supabase `reports` table.
 * Falls back to local prototype storage if Supabase is unconfigured.
 */
export async function fetchReports(district?: string): Promise<Report[]> {
  if (!isSupabaseConfigured) {
    const local = getLocalReports();
    if (district) {
      return local.filter((r) => r.district.toLowerCase() === district.toLowerCase() || r.district === district);
    }
    return local;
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

  return data.map(mapSupabaseReportToAppReport);
}

/**
 * Fetches a single complaint by its real ID from Supabase reports table.
 */
export async function fetchReportById(reportId: string): Promise<Report | null> {
  if (!isSupabaseConfigured) {
    const local = getLocalReports();
    return local.find((r) => r.id === reportId) || null;
  }

  const { data, error } = await supabase
    .from('reports')
    .select('*')
    .eq('id', reportId)
    .single();

  if (error) {
    console.error(`[Supabase SELECT report ${reportId} Error]:`, error);
    throw new Error(error.message || `Failed to fetch complaint #${reportId}`);
  }

  if (!data) return null;
  return mapSupabaseReportToAppReport(data);
}

/**
 * Updates a complaint's real status in Supabase `reports` table.
 * Allows authorities to transition: Submitted -> Acknowledged -> In Progress -> Resolved.
 */
export async function updateReportStatus(
  reportId: string,
  newStatus: 'pending' | 'submitted' | 'acknowledged' | 'in_progress' | 'resolved'
): Promise<Report> {
  if (!isSupabaseConfigured) {
    const local = getLocalReports();
    const idx = local.findIndex((r) => r.id === reportId);
    if (idx !== -1) {
      local[idx].status = newStatus;
      saveLocalReports(local);
      return local[idx];
    }
    throw new Error(`Report #${reportId} not found in local storage`);
  }

  const nowIso = new Date().toISOString();
  
  // Update the row in Supabase
  const { data, error } = await supabase
    .from('reports')
    .update({
      status: newStatus,
      updated_at: nowIso,
    })
    .eq('id', reportId)
    .select()
    .single();

  if (error) {
    console.error(`[Supabase UPDATE report status Error]:`, error);
    throw new Error(error.message || `Failed to update status for report #${reportId}`);
  }

  if (!data) {
    throw new Error(`No record found for report #${reportId}`);
  }

  return mapSupabaseReportToAppReport(data);
}

/**
 * Subscribes to Realtime updates on the Supabase `reports` table.
 */
export function subscribeToReportChanges(
  onUpdate: (updatedReport: Report) => void,
  onInsert?: (newReport: Report) => void,
  onDelete?: (deletedReportId: string) => void
): () => void {
  if (!isSupabaseConfigured) {
    return () => {};
  }

  const channel = supabase
    .channel('realtime:reports')
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'reports' },
      (payload) => {
        if (payload.new) {
          const appReport = mapSupabaseReportToAppReport(payload.new);
          onUpdate(appReport);
        }
      }
    )
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'reports' },
      (payload) => {
        if (payload.new && onInsert) {
          const appReport = mapSupabaseReportToAppReport(payload.new);
          onInsert(appReport);
        }
      }
    )
    .on(
      'postgres_changes',
      { event: 'DELETE', schema: 'public', table: 'reports' },
      (payload) => {
        if (payload.old && payload.old.id && onDelete) {
          onDelete(payload.old.id);
        }
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

/**
 * Extracts storage object path from a Supabase Storage public/signed URL or relative path.
 */
export function extractStoragePath(publicUrl: string, bucketName: string = 'report-images'): string | null {
  if (!publicUrl || typeof publicUrl !== 'string') return null;
  const cleanUrl = publicUrl.trim();
  if (!cleanUrl) return null;

  try {
    if (cleanUrl.startsWith('http://') || cleanUrl.startsWith('https://')) {
      const urlObj = new URL(cleanUrl);
      const pathname = urlObj.pathname;
      const bucketPrefix = `/storage/v1/object/public/${bucketName}/`;
      const bucketPrefixSign = `/storage/v1/object/sign/${bucketName}/`;
      const bucketPrefixAuth = `/storage/v1/object/authenticated/${bucketName}/`;
      
      if (pathname.includes(bucketPrefix)) {
        return decodeURIComponent(pathname.substring(pathname.indexOf(bucketPrefix) + bucketPrefix.length)).replace(/^\/+/, '');
      }
      if (pathname.includes(bucketPrefixSign)) {
        return decodeURIComponent(pathname.substring(pathname.indexOf(bucketPrefixSign) + bucketPrefixSign.length)).replace(/^\/+/, '');
      }
      if (pathname.includes(bucketPrefixAuth)) {
        return decodeURIComponent(pathname.substring(pathname.indexOf(bucketPrefixAuth) + bucketPrefixAuth.length)).replace(/^\/+/, '');
      }
      const altPrefix = `/${bucketName}/`;
      if (pathname.includes(altPrefix)) {
        return decodeURIComponent(pathname.substring(pathname.indexOf(altPrefix) + altPrefix.length)).replace(/^\/+/, '');
      }
      // If it's an external third-party URL (e.g. Unsplash), it's not in Supabase Storage
      return null;
    }
  } catch (e) {
    // Fall through to relative check
  }

  if (cleanUrl.includes(`${bucketName}/`)) {
    const parts = cleanUrl.split(`${bucketName}/`);
    return decodeURIComponent(parts[parts.length - 1].split('?')[0]).replace(/^\/+/, '');
  }

  // If path is already formatted as "userId/filename.jpg"
  if (!cleanUrl.startsWith('http') && cleanUrl.includes('/') && !cleanUrl.startsWith('data:')) {
    return cleanUrl.replace(/^\/+/, '');
  }

  return null;
}

/**
 * Permanently deletes a complaint from Supabase:
 * 1. Removes the associated image from Supabase Storage 'report-images' bucket (if image exists in Storage).
 * 2. Removes the associated voice note from Supabase Storage 'voice-notes' bucket (if audio exists in Storage).
 * 3. Deletes the complaint row from `public.reports`.
 */
export async function deleteReport(
  reportId: string,
  imageUrl?: string | null,
  voiceUrl?: string | null
): Promise<void> {
  if (!isSupabaseConfigured) {
    const local = getLocalReports();
    const updated = local.filter((r) => r.id !== reportId);
    saveLocalReports(updated);
    return;
  }

  // 1. Delete image from Storage if it belongs to 'report-images'
  if (imageUrl) {
    const imagePath = extractStoragePath(imageUrl, 'report-images');
    if (imagePath) {
      console.log(`[Supabase Storage]: Attempting to delete image object: "${imagePath}" from bucket "report-images"`);
      try {
        const { error: storageErr } = await supabase.storage
          .from('report-images')
          .remove([imagePath]);

        if (storageErr) {
          console.error(`[Supabase Storage Image Deletion Error for ${imagePath}]:`, storageErr);
          throw new Error(`Storage deletion failed: ${storageErr.message || 'Permission denied on storage.objects'}`);
        } else {
          console.log(`[Supabase Storage]: Successfully deleted image object "${imagePath}"`);
        }
      } catch (err: any) {
        console.error(`[Supabase Storage Exception during image deletion]:`, err);
        throw new Error(err.message || 'Failed to remove image from Supabase Storage bucket.');
      }
    }
  }

  // 2. Delete voice note from Storage if it belongs to 'voice-notes'
  if (voiceUrl) {
    const voicePath = extractStoragePath(voiceUrl, 'voice-notes');
    if (voicePath) {
      console.log(`[Supabase Storage]: Attempting to delete voice note: "${voicePath}" from bucket "voice-notes"`);
      try {
        const { error: voiceErr } = await supabase.storage
          .from('voice-notes')
          .remove([voicePath]);

        if (voiceErr) {
          console.warn(`[Supabase Storage Voice Deletion Warning for ${voicePath}]:`, voiceErr);
        } else {
          console.log(`[Supabase Storage]: Successfully deleted voice note "${voicePath}"`);
        }
      } catch (err: any) {
        console.warn(`[Supabase Storage Exception during voice deletion]:`, err);
      }
    }
  }

  // 3. Delete database row from public.reports
  console.log(`[Supabase Database]: Attempting to delete report row #${reportId} from public.reports`);
  const { error: dbError } = await supabase
    .from('reports')
    .delete()
    .eq('id', reportId);

  if (dbError) {
    console.error(`[Supabase DELETE report error for #${reportId}]:`, dbError);
    throw new Error(dbError.message || `Failed to delete complaint #${reportId} from database.`);
  }

  console.log(`[Supabase Database]: Successfully deleted report #${reportId}`);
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
    // Get current auth session
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    const session = sessionData?.session;
    const currentUserId = session?.user?.id || null;

    if (!currentUserId) {
      throw new Error('Authentication required: You must be logged in with a citizen account to submit a complaint.');
    }

    const currentUserName =
      session?.user?.user_metadata?.display_name ||
      session?.user?.user_metadata?.full_name ||
      (session?.user?.email ? session.user.email.split('@')[0] : 'Citizen');

    console.group('🔍 [Supabase Storage & Report Diagnostics]');
    console.log('Timestamp:', new Date().toISOString());
    console.log('Supabase Endpoint:', supabaseUrl);
    console.log('Auth Session Status:', `Authenticated (UID: ${currentUserId}, Email: ${session?.user?.email})`);
    if (sessionError) console.warn('Auth Session Error:', sessionError);

    let finalImageUrl = reportInput.imageUrl;
    let finalVoiceUrl: string | null = reportInput.voiceUrl || null;

    // Handle real voice note upload to Supabase Storage bucket 'voice-notes'
    if (reportInput.voiceFile) {
      try {
        const voiceBlob = reportInput.voiceFile;
        const voiceExt = voiceBlob.type?.includes('mp4') ? 'mp4' : voiceBlob.type?.includes('ogg') ? 'ogg' : 'webm';
        const voiceFileName = `${Date.now()}_voice_${Math.random().toString(36).slice(2, 9)}.${voiceExt}`;
        const voiceFilePath = currentUserId ? `${currentUserId}/${voiceFileName}` : `reports/${voiceFileName}`;
        const voiceContentType = voiceBlob.type || 'audio/webm';

        const { data: voiceUploadData, error: voiceUploadError } = await supabase.storage
          .from('voice-notes')
          .upload(voiceFilePath, voiceBlob, {
            contentType: voiceContentType,
            cacheControl: '3600',
            upsert: false,
          });

        if (!voiceUploadError && voiceUploadData?.path) {
          const { data: voicePublicUrlData } = supabase.storage
            .from('voice-notes')
            .getPublicUrl(voiceUploadData.path);
          if (voicePublicUrlData?.publicUrl) {
            finalVoiceUrl = voicePublicUrlData.publicUrl;
          }
        } else if (voiceUploadError) {
          console.warn('Voice note upload warning:', voiceUploadError);
        }
      } catch (voiceErr) {
        console.warn('Voice upload catch exception:', voiceErr);
      }
    }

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
      voice_url: finalVoiceUrl,
      district: reportInput.district || 'Wadala, Mumbai',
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
      voiceUrl: data.voice_url || finalVoiceUrl,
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
      aiDepartment: data.ai_department || department,
      status: data.status,
      upvotes: data.upvote_count || 0,
      comments: [],
      severity: data.severity,
      type: data.type || reportInput.type,
      userId: data.user_id || currentUserId,
      hasUserUpvoted: false,
      priority: data.priority,
    };

    return savedReport;
  }

  // 3. Fallback for unconfigured or offline state
  const fallbackReport: Report = {
    ...reportInput,
    id: `local-${Date.now().toString()}`,
    imageUrl: reportInput.imageUrl || '',
    voiceUrl: reportInput.voiceUrl || (reportInput.voiceFile ? URL.createObjectURL(reportInput.voiceFile) : null),
    media: reportInput.imageUrl
      ? [
          {
            id: `local-img-${Date.now()}`,
            type: 'image',
            url: reportInput.imageUrl,
          },
        ]
      : [],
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

  // Save to local prototype storage
  const currentList = getLocalReports();
  saveLocalReports([fallbackReport, ...currentList]);

  return fallbackReport;
}
