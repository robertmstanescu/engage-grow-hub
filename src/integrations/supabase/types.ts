export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      admin_invites: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
          id: string
          invited_by: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
          id?: string
          invited_by: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
          id?: string
          invited_by?: string
        }
        Relationships: []
      }
      admin_users: {
        Row: {
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      analytics_daily_salts: {
        Row: {
          day: string
          salt: string
        }
        ComputedFields: never
        Insert: {
          day: string
          salt: string
        }
        Update: {
          day?: string
          salt?: string
        }
        Relationships: []
      }
      blog_post_updates: {
        Row: {
          applied_at: string | null
          changes: NonNullable<Json>
          created_at: string
          created_by: string | null
          error: string | null
          id: string
          note: string | null
          post_id: string
          publish_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          applied_at?: string | null
          changes: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          error?: string | null
          id?: string
          note?: string | null
          post_id: string
          publish_at: string
          status?: string
        }
        Update: {
          applied_at?: string | null
          changes?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          error?: string | null
          id?: string
          note?: string | null
          post_id?: string
          publish_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "blog_post_updates_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "blog_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      blog_posts: {
        Row: {
          ai_summary: string | null
          author_image: string | null
          author_image_alt: string | null
          author_name: string | null
          category: string
          content: string
          cover_image: string | null
          cover_image_alt: string | null
          created_at: string
          draft_page_rows: Json | null
          excerpt: string | null
          expiry_at: string | null
          id: string
          lead_magnet_asset_id: string | null
          lead_magnet_cover_id: string | null
          meta_description: string | null
          meta_title: string | null
          og_image: string | null
          og_image_alt: string | null
          page_rows: NonNullable<Json>
          publish_at: string | null
          published_at: string | null
          revised_at: string | null
          slug: string
          status: string
          tags: string[] | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ai_summary?: string | null
          author_image?: string | null
          author_image_alt?: string | null
          author_name?: string | null
          category?: string
          content?: string
          cover_image?: string | null
          cover_image_alt?: string | null
          created_at?: string
          draft_page_rows?: Json | null
          excerpt?: string | null
          expiry_at?: string | null
          id?: string
          lead_magnet_asset_id?: string | null
          lead_magnet_cover_id?: string | null
          meta_description?: string | null
          meta_title?: string | null
          og_image?: string | null
          og_image_alt?: string | null
          page_rows?: NonNullable<Json>
          publish_at?: string | null
          published_at?: string | null
          revised_at?: string | null
          slug: string
          status?: string
          tags?: string[] | null
          title: string
          updated_at?: string
        }
        Update: {
          ai_summary?: string | null
          author_image?: string | null
          author_image_alt?: string | null
          author_name?: string | null
          category?: string
          content?: string
          cover_image?: string | null
          cover_image_alt?: string | null
          created_at?: string
          draft_page_rows?: Json | null
          excerpt?: string | null
          expiry_at?: string | null
          id?: string
          lead_magnet_asset_id?: string | null
          lead_magnet_cover_id?: string | null
          meta_description?: string | null
          meta_title?: string | null
          og_image?: string | null
          og_image_alt?: string | null
          page_rows?: NonNullable<Json>
          publish_at?: string | null
          published_at?: string | null
          revised_at?: string | null
          slug?: string
          status?: string
          tags?: string[] | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "blog_posts_lead_magnet_asset_id_fkey"
            columns: ["lead_magnet_asset_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blog_posts_lead_magnet_cover_id_fkey"
            columns: ["lead_magnet_cover_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      cms_pages: {
        Row: {
          ai_summary: string | null
          created_at: string
          draft_ai_summary: string | null
          draft_meta_description: string | null
          draft_meta_title: string | null
          draft_og_image: string | null
          draft_page_rows: Json | null
          expiry_at: string | null
          id: string
          meta_description: string | null
          meta_title: string | null
          og_image: string | null
          page_rows: NonNullable<Json>
          publish_at: string | null
          slug: string
          status: string
          template_type: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ai_summary?: string | null
          created_at?: string
          draft_ai_summary?: string | null
          draft_meta_description?: string | null
          draft_meta_title?: string | null
          draft_og_image?: string | null
          draft_page_rows?: Json | null
          expiry_at?: string | null
          id?: string
          meta_description?: string | null
          meta_title?: string | null
          og_image?: string | null
          page_rows?: NonNullable<Json>
          publish_at?: string | null
          slug: string
          status?: string
          template_type?: string
          title: string
          updated_at?: string
        }
        Update: {
          ai_summary?: string | null
          created_at?: string
          draft_ai_summary?: string | null
          draft_meta_description?: string | null
          draft_meta_title?: string | null
          draft_og_image?: string | null
          draft_page_rows?: Json | null
          expiry_at?: string | null
          id?: string
          meta_description?: string | null
          meta_title?: string | null
          og_image?: string | null
          page_rows?: NonNullable<Json>
          publish_at?: string | null
          slug?: string
          status?: string
          template_type?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      contacts: {
        Row: {
          ai_score: number | null
          attribution: Json | null
          company: string | null
          created_at: string
          email: string
          id: string
          linkedin_url: string | null
          message: string | null
          name: string
          subscribed_to_marketing: boolean
          zero_party_data: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          ai_score?: number | null
          attribution?: Json | null
          company?: string | null
          created_at?: string
          email: string
          id?: string
          linkedin_url?: string | null
          message?: string | null
          name: string
          subscribed_to_marketing?: boolean
          zero_party_data?: NonNullable<Json>
        }
        Update: {
          ai_score?: number | null
          attribution?: Json | null
          company?: string | null
          created_at?: string
          email?: string
          id?: string
          linkedin_url?: string | null
          message?: string | null
          name?: string
          subscribed_to_marketing?: boolean
          zero_party_data?: NonNullable<Json>
        }
        Relationships: []
      }
      email_campaigns: {
        Row: {
          created_at: string
          expiry_at: string | null
          html_content: string
          id: string
          publish_at: string | null
          recipient_count: number | null
          sent_at: string | null
          status: string
          subject: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expiry_at?: string | null
          html_content?: string
          id?: string
          publish_at?: string | null
          recipient_count?: number | null
          sent_at?: string | null
          status?: string
          subject: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          expiry_at?: string | null
          html_content?: string
          id?: string
          publish_at?: string | null
          recipient_count?: number | null
          sent_at?: string | null
          status?: string
          subject?: string
          updated_at?: string
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      global_widgets: {
        Row: {
          created_at: string
          data: NonNullable<Json>
          id: string
          name: string
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          name: string
          type: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          name?: string
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      icon_library: {
        Row: {
          created_at: string
          id: string
          mime_type: string | null
          name: string
          public_url: string
          storage_path: string
          tags: string[] | null
          updated_at: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          mime_type?: string | null
          name: string
          public_url: string
          storage_path: string
          tags?: string[] | null
          updated_at?: string
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          mime_type?: string | null
          name?: string
          public_url?: string
          storage_path?: string
          tags?: string[] | null
          updated_at?: string
          uploaded_by?: string | null
        }
        Relationships: []
      }
      integration_settings: {
        Row: {
          config: NonNullable<Json>
          id: string
          secret: Json | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          config?: NonNullable<Json>
          id: string
          secret?: Json | null
          updated_at?: string
        }
        Update: {
          config?: NonNullable<Json>
          id?: string
          secret?: Json | null
          updated_at?: string
        }
        Relationships: []
      }
      internal_settings: {
        Row: {
          key: string
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value: string
        }
        Update: {
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      leads: {
        Row: {
          attribution: Json | null
          company_university: string
          created_at: string
          download_history: string[]
          email: string
          full_name: string
          id: string
          marketing_consent: boolean
          title: string
          updated_at: string
          zero_party_data: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          attribution?: Json | null
          company_university: string
          created_at?: string
          download_history?: string[]
          email: string
          full_name: string
          id?: string
          marketing_consent?: boolean
          title: string
          updated_at?: string
          zero_party_data?: NonNullable<Json>
        }
        Update: {
          attribution?: Json | null
          company_university?: string
          created_at?: string
          download_history?: string[]
          email?: string
          full_name?: string
          id?: string
          marketing_consent?: boolean
          title?: string
          updated_at?: string
          zero_party_data?: NonNullable<Json>
        }
        Relationships: []
      }
      media_assets: {
        Row: {
          alt_text: string
          bucket: string
          created_at: string
          description: string
          folder_id: string | null
          id: string
          mime_type: string | null
          seo_metadata: NonNullable<Json>
          size_bytes: number | null
          storage_path: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          alt_text?: string
          bucket?: string
          created_at?: string
          description?: string
          folder_id?: string | null
          id?: string
          mime_type?: string | null
          seo_metadata?: NonNullable<Json>
          size_bytes?: number | null
          storage_path: string
          title?: string
          updated_at?: string
        }
        Update: {
          alt_text?: string
          bucket?: string
          created_at?: string
          description?: string
          folder_id?: string | null
          id?: string
          mime_type?: string | null
          seo_metadata?: NonNullable<Json>
          size_bytes?: number | null
          storage_path?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "media_assets_folder_id_fkey"
            columns: ["folder_id"]
            isOneToOne: false
            referencedRelation: "media_folders"
            referencedColumns: ["id"]
          },
        ]
      }
      media_folders: {
        Row: {
          created_at: string
          id: string
          name: string
          parent_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          parent_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          parent_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "media_folders_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "media_folders"
            referencedColumns: ["id"]
          },
        ]
      }
      page_revisions: {
        Row: {
          content: NonNullable<Json>
          created_at: string
          created_by: string | null
          entity_ref: string
          entity_type: string
          id: string
          label: string | null
          version: number
        }
        ComputedFields: never
        Insert: {
          content: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          entity_ref: string
          entity_type: string
          id?: string
          label?: string | null
          version: number
        }
        Update: {
          content?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          entity_ref?: string
          entity_type?: string
          id?: string
          label?: string | null
          version?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string | null
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      proof_points: {
        Row: {
          approved: boolean
          created_at: string
          id: string
          label: string
          pillars: string[]
          sort_order: number
          source_note: string
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          approved?: boolean
          created_at?: string
          id?: string
          label?: string
          pillars?: string[]
          sort_order?: number
          source_note?: string
          updated_at?: string
          value?: string
        }
        Update: {
          approved?: boolean
          created_at?: string
          id?: string
          label?: string
          pillars?: string[]
          sort_order?: number
          source_note?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      redirects: {
        Row: {
          created_at: string
          from_path: string
          id: string
          source: string
          status_code: number
          to_path: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          from_path: string
          id?: string
          source?: string
          status_code?: number
          to_path: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          from_path?: string
          id?: string
          source?: string
          status_code?: number
          to_path?: string
          updated_at?: string
        }
        Relationships: []
      }
      row_snippets: {
        Row: {
          created_at: string
          id: string
          name: string
          row_data: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          row_data: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          row_data?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      site_content: {
        Row: {
          content: NonNullable<Json>
          draft_content: Json | null
          expiry_at: string | null
          id: string
          publish_at: string | null
          section_key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content?: NonNullable<Json>
          draft_content?: Json | null
          expiry_at?: string | null
          id?: string
          publish_at?: string | null
          section_key: string
          updated_at?: string
        }
        Update: {
          content?: NonNullable<Json>
          draft_content?: Json | null
          expiry_at?: string | null
          id?: string
          publish_at?: string | null
          section_key?: string
          updated_at?: string
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      unified_analytics_logs: {
        Row: {
          attribution: Json | null
          browser: string | null
          category: string
          consent: string | null
          country: string | null
          country_source: string | null
          created_at: string
          device: string | null
          duration_seconds: number | null
          engaged: boolean
          entity_name: string
          id: string
          ip_hash: string | null
          is_bot: boolean
          is_returning: boolean
          language: string | null
          path: string
          referrer: string | null
          scroll_depth: number | null
          search_engine: string | null
          source: string
          stitched_email: string | null
          timezone: string | null
          user_agent: string
          view_id: string | null
          visit_id: string | null
          visit_key: string | null
          visit_started_at: string | null
          visitor_id: string | null
        }
        ComputedFields: never
        Insert: {
          attribution?: Json | null
          browser?: string | null
          category?: string
          consent?: string | null
          country?: string | null
          country_source?: string | null
          created_at?: string
          device?: string | null
          duration_seconds?: number | null
          engaged?: boolean
          entity_name?: string
          id?: string
          ip_hash?: string | null
          is_bot?: boolean
          is_returning?: boolean
          language?: string | null
          path: string
          referrer?: string | null
          scroll_depth?: number | null
          search_engine?: string | null
          source?: string
          stitched_email?: string | null
          timezone?: string | null
          user_agent?: string
          view_id?: string | null
          visit_id?: string | null
          visit_key?: string | null
          visit_started_at?: string | null
          visitor_id?: string | null
        }
        Update: {
          attribution?: Json | null
          browser?: string | null
          category?: string
          consent?: string | null
          country?: string | null
          country_source?: string | null
          created_at?: string
          device?: string | null
          duration_seconds?: number | null
          engaged?: boolean
          entity_name?: string
          id?: string
          ip_hash?: string | null
          is_bot?: boolean
          is_returning?: boolean
          language?: string | null
          path?: string
          referrer?: string | null
          scroll_depth?: number | null
          search_engine?: string | null
          source?: string
          stitched_email?: string | null
          timezone?: string | null
          user_agent?: string
          view_id?: string | null
          visit_id?: string | null
          visit_key?: string | null
          visit_started_at?: string | null
          visitor_id?: string | null
        }
        Relationships: []
      }
      unified_analytics_logs_archive_20260909: {
        Row: {
          attribution: Json | null
          browser: string | null
          category: string | null
          country: string | null
          country_source: string | null
          created_at: string | null
          device: string | null
          duration_seconds: number | null
          engaged: boolean | null
          entity_name: string | null
          id: string | null
          ip_hash: string | null
          is_bot: boolean | null
          path: string | null
          referrer: string | null
          scroll_depth: number | null
          search_engine: string | null
          source: string | null
          stitched_email: string | null
          timezone: string | null
          user_agent: string | null
          view_id: string | null
          visitor_id: string | null
        }
        ComputedFields: never
        Insert: {
          attribution?: Json | null
          browser?: string | null
          category?: string | null
          country?: string | null
          country_source?: string | null
          created_at?: string | null
          device?: string | null
          duration_seconds?: number | null
          engaged?: boolean | null
          entity_name?: string | null
          id?: string | null
          ip_hash?: string | null
          is_bot?: boolean | null
          path?: string | null
          referrer?: string | null
          scroll_depth?: number | null
          search_engine?: string | null
          source?: string | null
          stitched_email?: string | null
          timezone?: string | null
          user_agent?: string | null
          view_id?: string | null
          visitor_id?: string | null
        }
        Update: {
          attribution?: Json | null
          browser?: string | null
          category?: string | null
          country?: string | null
          country_source?: string | null
          created_at?: string | null
          device?: string | null
          duration_seconds?: number | null
          engaged?: boolean | null
          entity_name?: string | null
          id?: string | null
          ip_hash?: string | null
          is_bot?: boolean | null
          path?: string | null
          referrer?: string | null
          scroll_depth?: number | null
          search_engine?: string | null
          source?: string | null
          stitched_email?: string | null
          timezone?: string | null
          user_agent?: string | null
          view_id?: string | null
          visitor_id?: string | null
        }
        Relationships: []
      }
      work_items: {
        Row: {
          ai_summary: string
          card_style: string
          case_proof_ids: string[]
          case_rows: NonNullable<Json>
          cover_image: string
          cover_image_alt: string
          created_at: string
          draft_ai_summary: string | null
          draft_case_rows: NonNullable<Json>
          draft_meta_description: string | null
          draft_meta_title: string | null
          expiry_at: string | null
          featured_home: boolean
          gallery: NonNullable<Json>
          has_case_study: boolean
          honesty_label: string
          id: string
          link_out: string
          meta_description: string
          meta_title: string
          metric: string
          metric_label: string
          og_image: string
          pillar: string
          proof_point_id: string | null
          publish_at: string | null
          published_at: string | null
          pull_line: string
          role_title: string
          slug: string
          sort_order: number
          status: string
          summary: string
          tags: string[]
          title: string
          type: string
          updated_at: string
          year: string
        }
        ComputedFields: never
        Insert: {
          ai_summary?: string
          card_style?: string
          case_proof_ids?: string[]
          case_rows?: NonNullable<Json>
          cover_image?: string
          cover_image_alt?: string
          created_at?: string
          draft_ai_summary?: string | null
          draft_case_rows?: NonNullable<Json>
          draft_meta_description?: string | null
          draft_meta_title?: string | null
          expiry_at?: string | null
          featured_home?: boolean
          gallery?: NonNullable<Json>
          has_case_study?: boolean
          honesty_label?: string
          id?: string
          link_out?: string
          meta_description?: string
          meta_title?: string
          metric?: string
          metric_label?: string
          og_image?: string
          pillar?: string
          proof_point_id?: string | null
          publish_at?: string | null
          published_at?: string | null
          pull_line?: string
          role_title?: string
          slug: string
          sort_order?: number
          status?: string
          summary?: string
          tags?: string[]
          title?: string
          type?: string
          updated_at?: string
          year?: string
        }
        Update: {
          ai_summary?: string
          card_style?: string
          case_proof_ids?: string[]
          case_rows?: NonNullable<Json>
          cover_image?: string
          cover_image_alt?: string
          created_at?: string
          draft_ai_summary?: string | null
          draft_case_rows?: NonNullable<Json>
          draft_meta_description?: string | null
          draft_meta_title?: string | null
          expiry_at?: string | null
          featured_home?: boolean
          gallery?: NonNullable<Json>
          has_case_study?: boolean
          honesty_label?: string
          id?: string
          link_out?: string
          meta_description?: string
          meta_title?: string
          metric?: string
          metric_label?: string
          og_image?: string
          pillar?: string
          proof_point_id?: string | null
          publish_at?: string | null
          published_at?: string | null
          pull_line?: string
          role_title?: string
          slug?: string
          sort_order?: number
          status?: string
          summary?: string
          tags?: string[]
          title?: string
          type?: string
          updated_at?: string
          year?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_items_proof_point_id_fkey"
            columns: ["proof_point_id"]
            isOneToOne: false
            referencedRelation: "proof_points"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      site_content_public: {
        Row: {
          content: Json | null
          draft_content: Json | null
          id: string | null
          section_key: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      analytics_housekeeping: { Args: { p_now?: string }; Returns: undefined }
      analytics_is_fleet: {
        Args: { p_ip_hash: string; p_user_agent: string; p_visitor_id?: string }
        Returns: boolean
      }
      analytics_page_breakdown: {
        Args: {
          p_dimension?: string
          p_path: string
          p_since: string
          p_until: string
        }
        Returns: {
          label: string
          visits: number
        }[]
      }
      analytics_page_stats: {
        Args: {
          p_category?: string
          p_country?: string
          p_since: string
          p_traffic?: string
          p_until: string
        }
        Returns: {
          avg_duration: number
          avg_scroll: number
          path: string
          unique_visitors: number
          views: number
        }[]
      }
      analytics_page_transitions: {
        Args: { p_limit?: number; p_since: string; p_until: string }
        Returns: {
          from_path: string
          to_path: string
          transitions: number
        }[]
      }
      analytics_page_trend: {
        Args: { p_path: string; p_since: string; p_until: string }
        Returns: {
          day: string
          unique_visitors: number
          views: number
        }[]
      }
      analytics_record_view: {
        Args: { p: Json; p_now?: string }
        Returns: {
          recorded: boolean
          view_id: string
        }[]
      }
      analytics_referrer_stats: {
        Args: { p_since: string; p_traffic?: string; p_until: string }
        Returns: {
          kind: string
          label: string
          unique_visitors: number
          visits: number
        }[]
      }
      analytics_visitor_depth: {
        Args: { p_since: string; p_until: string }
        Returns: {
          avg_pages_per_visitor: number
          multi_page_visitors: number
          total_visitors: number
        }[]
      }
      apply_due_blog_post_updates: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      email_queue_dispatch: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      get_public_media_asset: {
        Args: { _id: string }
        Returns: {
          alt_text: string
          bucket: string
          description: string
          id: string
          mime_type: string
          size_bytes: number
          storage_path: string
          title: string
        }[]
      }
      get_site_content_public_rows: {
        Args: Record<PropertyKey, never>
        Returns: {
          content: Json
          draft_content: Json
          id: string
          section_key: string
          updated_at: string
        }[]
      }
      is_admin: { Args: { _user_id: string }; Returns: boolean }
      is_public_site_section: { Args: { _key: string }; Returns: boolean }
      is_published_global_widget: { Args: { _id: string }; Returns: boolean }
      lookup_public_redirect: {
        Args: { _from_path: string }
        Returns: {
          status_code: number
          to_path: string
        }[]
      }
      merge_widget_data_by_type: {
        Args: { patch: Json; rows: Json; target_type: string }
        Returns: Json
      }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      ping_indexnow_scheduled: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
      restore_page_revision: {
        Args: { _revision_id: string }
        Returns: undefined
      }
      run_scheduled_publishing: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      snapshot_page_revision: {
        Args: {
          _content: Json
          _entity_ref: string
          _entity_type: string
          _label?: string
        }
        Returns: undefined
      }
      stitch_visitor_to_email: {
        Args: { _email: string; _visitor_id: string }
        Returns: number
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
