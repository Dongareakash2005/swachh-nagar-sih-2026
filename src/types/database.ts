export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

// ────────────────────────────────────────────────────────────
// Database type definitions for Swachh Nagar Supabase schema
// These types are auto-inferred by the Supabase client when
// passed as the generic parameter to createClient<Database>()
// ────────────────────────────────────────────────────────────

export type Database = {
  public: {
    Tables: {
      // ── reports ──────────────────────────────────────────
      reports: {
        Row: {
          id: string;
          title: string;
          description: string | null;
          image_url: string | null;
          voice_url: string | null;
          district: string;
          ward: string | null;
          street: string | null;
          lat: number | null;
          lng: number | null;
          ai_tag: string | null;
          ai_confidence: number | null;
          ai_department: string | null;
          status: 'pending' | 'acknowledged' | 'submitted' | 'in_progress' | 'resolved';
          type: string | null;
          priority: 'high' | 'medium' | 'low';
          severity: number;
          upvote_count: number;
          comment_count: number;
          user_id: string | null;
          user_name: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          description?: string | null;
          image_url?: string | null;
          voice_url?: string | null;
          district?: string;
          ward?: string | null;
          street?: string | null;
          lat?: number | null;
          lng?: number | null;
          ai_tag?: string | null;
          ai_confidence?: number | null;
          ai_department?: string | null;
          status?: 'pending' | 'acknowledged' | 'submitted' | 'in_progress' | 'resolved';
          type?: string | null;
          priority?: 'high' | 'medium' | 'low';
          severity?: number;
          upvote_count?: number;
          comment_count?: number;
          user_id?: string | null;
          user_name?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          description?: string | null;
          image_url?: string | null;
          voice_url?: string | null;
          district?: string;
          ward?: string | null;
          street?: string | null;
          lat?: number | null;
          lng?: number | null;
          ai_tag?: string | null;
          ai_confidence?: number | null;
          ai_department?: string | null;
          status?: 'pending' | 'acknowledged' | 'submitted' | 'in_progress' | 'resolved';
          type?: string | null;
          priority?: 'high' | 'medium' | 'low';
          severity?: number;
          upvote_count?: number;
          comment_count?: number;
          user_id?: string | null;
          user_name?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };

      // ── comments ─────────────────────────────────────────
      comments: {
        Row: {
          id: string;
          report_id: string;
          user_id: string | null;
          author: string;
          text: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          report_id: string;
          user_id?: string | null;
          author?: string;
          text: string;
          created_at?: string;
        };
        Update: {
          author?: string;
          text?: string;
        };
        Relationships: [];
      };

      // ── upvotes ──────────────────────────────────────────
      upvotes: {
        Row: {
          id: string;
          report_id: string;
          user_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          report_id: string;
          user_id: string;
          created_at?: string;
        };
        Update: never; // Upvotes are immutable once created
        Relationships: [];
      };

      // ── profiles ─────────────────────────────────────────
      profiles: {
        Row: {
          id: string;
          display_name: string;
          district: string;
          language: 'english' | 'hindi' | 'bengali' | 'santhali' | 'nagpuri';
          total_reports: number;
          role?: 'citizen' | 'admin' | 'authority';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name?: string;
          district?: string;
          language?: 'english' | 'hindi' | 'bengali' | 'santhali' | 'nagpuri';
          total_reports?: number;
          role?: 'citizen' | 'admin' | 'authority';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          display_name?: string;
          district?: string;
          language?: 'english' | 'hindi' | 'bengali' | 'santhali' | 'nagpuri';
          total_reports?: number;
          role?: 'citizen' | 'admin' | 'authority';
          updated_at?: string;
        };
        Relationships: [];
      };
    };

    Views: {
      [_ in never]: never;
    };

    Functions: {
      [_ in never]: never;
    };

    Enums: {
      [_ in never]: never;
    };
  };
};

// ────────────────────────────────────────────────────────────
// Convenience type aliases for use throughout the app
// These match the existing Report/Comment interfaces in App.tsx
// to make integration easier in later phases.
// ────────────────────────────────────────────────────────────

export type DbReport  = Database['public']['Tables']['reports']['Row'];
export type DbComment = Database['public']['Tables']['comments']['Row'];
export type DbUpvote  = Database['public']['Tables']['upvotes']['Row'];
export type DbProfile = Database['public']['Tables']['profiles']['Row'];

export type DbReportInsert  = Database['public']['Tables']['reports']['Insert'];
export type DbCommentInsert = Database['public']['Tables']['comments']['Insert'];
export type DbUpvoteInsert  = Database['public']['Tables']['upvotes']['Insert'];
export type DbProfileInsert = Database['public']['Tables']['profiles']['Insert'];

export type DbReportUpdate  = Database['public']['Tables']['reports']['Update'];
export type DbProfileUpdate = Database['public']['Tables']['profiles']['Update'];
