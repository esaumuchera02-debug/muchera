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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      client_projects: {
        Row: {
          contact_email: string
          contact_name: string
          contact_phone: string | null
          created_at: string
          delivery_files: NonNullable<Json>
          description: string
          id: string
          payment_preference: string
          payment_stage: string
          progress_note: string
          service_slug: string
          status: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          contact_email: string
          contact_name: string
          contact_phone?: string | null
          created_at?: string
          delivery_files?: NonNullable<Json>
          description: string
          id?: string
          payment_preference?: string
          payment_stage?: string
          progress_note?: string
          service_slug: string
          status?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          contact_email?: string
          contact_name?: string
          contact_phone?: string | null
          created_at?: string
          delivery_files?: NonNullable<Json>
          description?: string
          id?: string
          payment_preference?: string
          payment_stage?: string
          progress_note?: string
          service_slug?: string
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      client_support_tickets: {
        Row: {
          admin_reply: string | null
          category: string
          client_email: string
          created_at: string
          id: string
          message: string
          reference: string
          responded_at: string | null
          responded_by: string | null
          status: string
          subject: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_reply?: string | null
          category: string
          client_email: string
          created_at?: string
          id?: string
          message: string
          reference?: string
          responded_at?: string | null
          responded_by?: string | null
          status?: string
          subject: string
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_reply?: string | null
          category?: string
          client_email?: string
          created_at?: string
          id?: string
          message?: string
          reference?: string
          responded_at?: string | null
          responded_by?: string | null
          status?: string
          subject?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      custom_offer_payments: {
        Row: {
          amount: number
          checkout_request_id: string | null
          created_at: string
          id: string
          merchant_request_id: string | null
          mpesa_receipt: string | null
          offer_id: string
          paid_at: string | null
          phone: string
          result_code: string | null
          result_description: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          checkout_request_id?: string | null
          created_at?: string
          id?: string
          merchant_request_id?: string | null
          mpesa_receipt?: string | null
          offer_id: string
          paid_at?: string | null
          phone: string
          result_code?: string | null
          result_description?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          checkout_request_id?: string | null
          created_at?: string
          id?: string
          merchant_request_id?: string | null
          mpesa_receipt?: string | null
          offer_id?: string
          paid_at?: string | null
          phone?: string
          result_code?: string | null
          result_description?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "custom_offer_payments_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "custom_offers"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_offer_sale_payments: {
        Row: {
          amount: number
          checkout_request_id: string | null
          created_at: string
          id: string
          merchant_request_id: string | null
          mpesa_receipt: string | null
          paid_at: string | null
          phone: string
          result_code: string | null
          result_description: string | null
          sale_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          checkout_request_id?: string | null
          created_at?: string
          id?: string
          merchant_request_id?: string | null
          mpesa_receipt?: string | null
          paid_at?: string | null
          phone: string
          result_code?: string | null
          result_description?: string | null
          sale_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          checkout_request_id?: string | null
          created_at?: string
          id?: string
          merchant_request_id?: string | null
          mpesa_receipt?: string | null
          paid_at?: string | null
          phone?: string
          result_code?: string | null
          result_description?: string | null
          sale_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "custom_offer_sale_payments_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "custom_offer_sales"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_offer_sales: {
        Row: {
          amount_kes: number
          client_email: string | null
          client_name: string
          client_phone: string | null
          created_at: string
          created_by: string
          discount: number
          id: string
          line_items: NonNullable<Json>
          offer_number: string
          paid_at: string | null
          payment_method: string
          payment_reference: string | null
          receipt_email_error: string | null
          receipt_email_sent_at: string | null
          receipt_email_status: string
          service_description: string
          status: string
          subtotal: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_kes: number
          client_email?: string | null
          client_name: string
          client_phone?: string | null
          created_at?: string
          created_by: string
          discount?: number
          id?: string
          line_items?: NonNullable<Json>
          offer_number: string
          paid_at?: string | null
          payment_method: string
          payment_reference?: string | null
          receipt_email_error?: string | null
          receipt_email_sent_at?: string | null
          receipt_email_status?: string
          service_description: string
          status?: string
          subtotal: number
          updated_at?: string
        }
        Update: {
          amount_kes?: number
          client_email?: string | null
          client_name?: string
          client_phone?: string | null
          created_at?: string
          created_by?: string
          discount?: number
          id?: string
          line_items?: NonNullable<Json>
          offer_number?: string
          paid_at?: string | null
          payment_method?: string
          payment_reference?: string | null
          receipt_email_error?: string | null
          receipt_email_sent_at?: string | null
          receipt_email_status?: string
          service_description?: string
          status?: string
          subtotal?: number
          updated_at?: string
        }
        Relationships: []
      }
      custom_offers: {
        Row: {
          accepted_at: string | null
          access_token_hash: string
          client_email: string
          client_name: string
          client_phone: string
          created_at: string
          created_by: string
          deposit_amount: number
          description: string | null
          discount: number
          expires_at: string | null
          id: string
          line_items: NonNullable<Json>
          notes: string | null
          offer_number: string
          status: string
          subtotal: number
          terms: string | null
          title: string
          total_amount: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          access_token_hash: string
          client_email: string
          client_name: string
          client_phone: string
          created_at?: string
          created_by: string
          deposit_amount?: number
          description?: string | null
          discount?: number
          expires_at?: string | null
          id?: string
          line_items?: NonNullable<Json>
          notes?: string | null
          offer_number: string
          status?: string
          subtotal: number
          terms?: string | null
          title: string
          total_amount: number
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          access_token_hash?: string
          client_email?: string
          client_name?: string
          client_phone?: string
          created_at?: string
          created_by?: string
          deposit_amount?: number
          description?: string | null
          discount?: number
          expires_at?: string | null
          id?: string
          line_items?: NonNullable<Json>
          notes?: string | null
          offer_number?: string
          status?: string
          subtotal?: number
          terms?: string | null
          title?: string
          total_amount?: number
          updated_at?: string
        }
        Relationships: []
      }
      data_retention_actions: {
        Row: {
          action: string
          created_at: string
          data_category: string
          evidence_reference: string | null
          id: string
          next_review_at: string | null
          reason: string
          record_reference: string | null
          reviewed_by: string | null
          source_system: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          data_category: string
          evidence_reference?: string | null
          id?: string
          next_review_at?: string | null
          reason: string
          record_reference?: string | null
          reviewed_by?: string | null
          source_system: string
        }
        Update: {
          action?: string
          created_at?: string
          data_category?: string
          evidence_reference?: string | null
          id?: string
          next_review_at?: string | null
          reason?: string
          record_reference?: string | null
          reviewed_by?: string | null
          source_system?: string
        }
        Relationships: []
      }
      mobilesasa_delivery_reports: {
        Row: {
          cost: number | null
          delivery_code: string | null
          delivery_status: string | null
          delivery_time: string | null
          description: string | null
          gateway: string | null
          id: number
          msisdn: string | null
          payload: NonNullable<Json>
          provider_created_at: string | null
          provider_updated_at: string | null
          received_at: string
          reference: string
          sender: string | null
          status: string
          tracking_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cost?: number | null
          delivery_code?: string | null
          delivery_status?: string | null
          delivery_time?: string | null
          description?: string | null
          gateway?: string | null
          id?: never
          msisdn?: string | null
          payload?: NonNullable<Json>
          provider_created_at?: string | null
          provider_updated_at?: string | null
          received_at?: string
          reference: string
          sender?: string | null
          status: string
          tracking_id?: string | null
          updated_at?: string
        }
        Update: {
          cost?: number | null
          delivery_code?: string | null
          delivery_status?: string | null
          delivery_time?: string | null
          description?: string | null
          gateway?: string | null
          id?: never
          msisdn?: string | null
          payload?: NonNullable<Json>
          provider_created_at?: string | null
          provider_updated_at?: string | null
          received_at?: string
          reference?: string
          sender?: string | null
          status?: string
          tracking_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          entity_id: string | null
          entity_type: string | null
          href: string
          id: string
          message: string
          read_at: string | null
          recipient_user_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          href?: string
          id?: string
          message: string
          read_at?: string | null
          recipient_user_id: string
          title: string
        }
        Update: {
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          href?: string
          id?: string
          message?: string
          read_at?: string | null
          recipient_user_id?: string
          title?: string
        }
        Relationships: []
      }
      paypal_payment_sessions: {
        Row: {
          amount_kes: number
          amount_usd: number
          created_at: string
          currency: string
          custom_offer_id: string | null
          customer_email: string
          exchange_rate: number
          expires_at: string
          flow_type: string
          id: string
          idempotency_key: string
          metadata: NonNullable<Json>
          paid_at: string | null
          paypal_capture_id: string | null
          paypal_order_id: string | null
          paypal_payer_email: string | null
          paypal_payer_id: string | null
          print_order_id: string | null
          project_quote_id: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_kes: number
          amount_usd: number
          created_at?: string
          currency?: string
          custom_offer_id?: string | null
          customer_email: string
          exchange_rate: number
          expires_at: string
          flow_type: string
          id?: string
          idempotency_key: string
          metadata?: NonNullable<Json>
          paid_at?: string | null
          paypal_capture_id?: string | null
          paypal_order_id?: string | null
          paypal_payer_email?: string | null
          paypal_payer_id?: string | null
          print_order_id?: string | null
          project_quote_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          amount_kes?: number
          amount_usd?: number
          created_at?: string
          currency?: string
          custom_offer_id?: string | null
          customer_email?: string
          exchange_rate?: number
          expires_at?: string
          flow_type?: string
          id?: string
          idempotency_key?: string
          metadata?: NonNullable<Json>
          paid_at?: string | null
          paypal_capture_id?: string | null
          paypal_order_id?: string | null
          paypal_payer_email?: string | null
          paypal_payer_id?: string | null
          print_order_id?: string | null
          project_quote_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "paypal_payment_sessions_custom_offer_id_fkey"
            columns: ["custom_offer_id"]
            isOneToOne: false
            referencedRelation: "custom_offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "paypal_payment_sessions_print_order_id_fkey"
            columns: ["print_order_id"]
            isOneToOne: false
            referencedRelation: "print_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "paypal_payment_sessions_project_quote_id_fkey"
            columns: ["project_quote_id"]
            isOneToOne: false
            referencedRelation: "project_quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      paypal_webhook_events: {
        Row: {
          event_type: string
          id: string
          paypal_event_id: string
          processed_at: string | null
          processing_error: string | null
          processing_status: string
          received_at: string
          resource_id: string | null
        }
        ComputedFields: never
        Insert: {
          event_type: string
          id?: string
          paypal_event_id: string
          processed_at?: string | null
          processing_error?: string | null
          processing_status?: string
          received_at?: string
          resource_id?: string | null
        }
        Update: {
          event_type?: string
          id?: string
          paypal_event_id?: string
          processed_at?: string | null
          processing_error?: string | null
          processing_status?: string
          received_at?: string
          resource_id?: string | null
        }
        Relationships: []
      }
      portfolio_projects: {
        Row: {
          alt: string
          category: string
          created_at: string
          deliverables: NonNullable<Json>
          description: string
          earnings: string | null
          freelancer_response: string | null
          gallery: NonNullable<Json>
          id: string
          image_url: string | null
          is_featured: boolean
          is_published: boolean
          overview: string
          period: string | null
          process: NonNullable<Json>
          rating: number | null
          review: string | null
          slug: string
          sort_order: number
          title: string
          updated_at: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          alt?: string
          category?: string
          created_at?: string
          deliverables?: NonNullable<Json>
          description?: string
          earnings?: string | null
          freelancer_response?: string | null
          gallery?: NonNullable<Json>
          id?: string
          image_url?: string | null
          is_featured?: boolean
          is_published?: boolean
          overview?: string
          period?: string | null
          process?: NonNullable<Json>
          rating?: number | null
          review?: string | null
          slug: string
          sort_order?: number
          title: string
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          alt?: string
          category?: string
          created_at?: string
          deliverables?: NonNullable<Json>
          description?: string
          earnings?: string | null
          freelancer_response?: string | null
          gallery?: NonNullable<Json>
          id?: string
          image_url?: string | null
          is_featured?: boolean
          is_published?: boolean
          overview?: string
          period?: string | null
          process?: NonNullable<Json>
          rating?: number | null
          review?: string | null
          slug?: string
          sort_order?: number
          title?: string
          updated_at?: string
          video_url?: string | null
        }
        Relationships: []
      }
      print_artwork_upload_quotas: {
        Row: {
          file_count: number
          identifier_hash: string
          total_bytes: number
          updated_at: string
          window_started_at: string
        }
        ComputedFields: never
        Insert: {
          file_count?: number
          identifier_hash: string
          total_bytes?: number
          updated_at?: string
          window_started_at?: string
        }
        Update: {
          file_count?: number
          identifier_hash?: string
          total_bytes?: number
          updated_at?: string
          window_started_at?: string
        }
        Relationships: []
      }
      print_artwork_upload_reservations: {
        Row: {
          consumed_at: string | null
          created_at: string
          expires_at: string
          object_path: string
          order_id: string | null
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          consumed_at?: string | null
          created_at?: string
          expires_at: string
          object_path: string
          order_id?: string | null
          token_hash: string
        }
        Update: {
          consumed_at?: string | null
          created_at?: string
          expires_at?: string
          object_path?: string
          order_id?: string | null
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "print_artwork_upload_reservations_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "print_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      print_delivery_quote_cache: {
        Row: {
          created_at: string
          delivery_fee: number
          destination_hash: string
          distance_km: number
          expires_at: string
          is_nairobi_county: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          delivery_fee: number
          destination_hash: string
          distance_km: number
          expires_at: string
          is_nairobi_county?: boolean
        }
        Update: {
          created_at?: string
          delivery_fee?: number
          destination_hash?: string
          distance_km?: number
          expires_at?: string
          is_nairobi_county?: boolean
        }
        Relationships: []
      }
      print_delivery_rate_limits: {
        Row: {
          client_key: string
          request_count: number
          updated_at: string
          window_started_at: string
        }
        ComputedFields: never
        Insert: {
          client_key: string
          request_count?: number
          updated_at?: string
          window_started_at?: string
        }
        Update: {
          client_key?: string
          request_count?: number
          updated_at?: string
          window_started_at?: string
        }
        Relationships: []
      }
      print_discount_redemptions: {
        Row: {
          created_at: string
          email: string
          order_id: string
          redeemed_at: string | null
          reserved_until: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          order_id: string
          redeemed_at?: string | null
          reserved_until: string
        }
        Update: {
          created_at?: string
          email?: string
          order_id?: string
          redeemed_at?: string | null
          reserved_until?: string
        }
        Relationships: [
          {
            foreignKeyName: "print_discount_redemptions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "print_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      print_discount_verifications: {
        Row: {
          attempts: number
          code_hash: string
          consumed_at: string | null
          created_at: string
          email: string
          expires_at: string
          session_token_hash: string | null
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          code_hash: string
          consumed_at?: string | null
          created_at?: string
          email: string
          expires_at: string
          session_token_hash?: string | null
          verified_at?: string | null
        }
        Update: {
          attempts?: number
          code_hash?: string
          consumed_at?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          session_token_hash?: string | null
          verified_at?: string | null
        }
        Relationships: []
      }
      print_order_payments: {
        Row: {
          amount: number
          checkout_request_id: string | null
          created_at: string
          id: string
          merchant_request_id: string | null
          mpesa_receipt: string | null
          order_id: string
          paid_at: string | null
          payment_method: string
          paypal_session_id: string | null
          phone: string | null
          result_code: string | null
          result_description: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          checkout_request_id?: string | null
          created_at?: string
          id?: string
          merchant_request_id?: string | null
          mpesa_receipt?: string | null
          order_id: string
          paid_at?: string | null
          payment_method?: string
          paypal_session_id?: string | null
          phone?: string | null
          result_code?: string | null
          result_description?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          checkout_request_id?: string | null
          created_at?: string
          id?: string
          merchant_request_id?: string | null
          mpesa_receipt?: string | null
          order_id?: string
          paid_at?: string | null
          payment_method?: string
          paypal_session_id?: string | null
          phone?: string | null
          result_code?: string | null
          result_description?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "print_order_payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "print_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "print_order_payments_paypal_session_id_fkey"
            columns: ["paypal_session_id"]
            isOneToOne: false
            referencedRelation: "paypal_payment_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      print_orders: {
        Row: {
          age_or_guardian_confirmed_at: string | null
          artwork_files: NonNullable<Json>
          company_name: string | null
          created_at: string
          customer_email: string
          customer_name: string
          customer_phone: string
          customer_user_id: string | null
          delivery_address: string | null
          delivery_distance_km: number | null
          delivery_fee: number
          delivery_notes: string | null
          delivery_zone: string | null
          discount_amount: number
          discount_email: string | null
          etims_requested: boolean
          fulfilment_method: string
          id: string
          items: NonNullable<Json>
          kra_pin: string | null
          matatu_destination: string | null
          matatu_recipient: string | null
          matatu_recipient_phone: string | null
          matatu_route: string | null
          offers_opt_in: boolean
          order_number: string
          paid_at: string | null
          payment_phone: string | null
          preferred_date: string | null
          privacy_acknowledged_at: string | null
          privacy_notice_version: string | null
          status: string
          status_email_error: string | null
          status_email_sent_at: string | null
          status_email_status: string
          status_token_hash: string | null
          subtotal: number
          terms_accepted_at: string | null
          terms_version: string | null
          total_amount: number
          turnaround: string
          turnaround_fee: number
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          age_or_guardian_confirmed_at?: string | null
          artwork_files?: NonNullable<Json>
          company_name?: string | null
          created_at?: string
          customer_email: string
          customer_name: string
          customer_phone: string
          customer_user_id?: string | null
          delivery_address?: string | null
          delivery_distance_km?: number | null
          delivery_fee?: number
          delivery_notes?: string | null
          delivery_zone?: string | null
          discount_amount?: number
          discount_email?: string | null
          etims_requested?: boolean
          fulfilment_method: string
          id?: string
          items: NonNullable<Json>
          kra_pin?: string | null
          matatu_destination?: string | null
          matatu_recipient?: string | null
          matatu_recipient_phone?: string | null
          matatu_route?: string | null
          offers_opt_in?: boolean
          order_number: string
          paid_at?: string | null
          payment_phone?: string | null
          preferred_date?: string | null
          privacy_acknowledged_at?: string | null
          privacy_notice_version?: string | null
          status?: string
          status_email_error?: string | null
          status_email_sent_at?: string | null
          status_email_status?: string
          status_token_hash?: string | null
          subtotal: number
          terms_accepted_at?: string | null
          terms_version?: string | null
          total_amount: number
          turnaround: string
          turnaround_fee?: number
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          age_or_guardian_confirmed_at?: string | null
          artwork_files?: NonNullable<Json>
          company_name?: string | null
          created_at?: string
          customer_email?: string
          customer_name?: string
          customer_phone?: string
          customer_user_id?: string | null
          delivery_address?: string | null
          delivery_distance_km?: number | null
          delivery_fee?: number
          delivery_notes?: string | null
          delivery_zone?: string | null
          discount_amount?: number
          discount_email?: string | null
          etims_requested?: boolean
          fulfilment_method?: string
          id?: string
          items?: NonNullable<Json>
          kra_pin?: string | null
          matatu_destination?: string | null
          matatu_recipient?: string | null
          matatu_recipient_phone?: string | null
          matatu_route?: string | null
          offers_opt_in?: boolean
          order_number?: string
          paid_at?: string | null
          payment_phone?: string | null
          preferred_date?: string | null
          privacy_acknowledged_at?: string | null
          privacy_notice_version?: string | null
          status?: string
          status_email_error?: string | null
          status_email_sent_at?: string | null
          status_email_status?: string
          status_token_hash?: string | null
          subtotal?: number
          terms_accepted_at?: string | null
          terms_version?: string | null
          total_amount?: number
          turnaround?: string
          turnaround_fee?: number
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      privacy_data_request_events: {
        Row: {
          actor_id: string | null
          created_at: string
          event_type: string
          id: string
          new_identity_status: string | null
          new_status: string | null
          old_identity_status: string | null
          old_status: string | null
          request_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          created_at?: string
          event_type: string
          id?: string
          new_identity_status?: string | null
          new_status?: string | null
          old_identity_status?: string | null
          old_status?: string | null
          request_id: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          event_type?: string
          id?: string
          new_identity_status?: string | null
          new_status?: string | null
          old_identity_status?: string | null
          old_status?: string | null
          request_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "privacy_data_request_events_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "privacy_data_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      privacy_data_request_otps: {
        Row: {
          attempts: number
          code_hash: string
          code_salt: string
          consumed_at: string | null
          created_at: string
          expires_at: string
          id: string
          request_id: string
          resend_after: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          code_hash: string
          code_salt: string
          consumed_at?: string | null
          created_at?: string
          expires_at: string
          id?: string
          request_id: string
          resend_after: string
        }
        Update: {
          attempts?: number
          code_hash?: string
          code_salt?: string
          consumed_at?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          request_id?: string
          resend_after?: string
        }
        Relationships: [
          {
            foreignKeyName: "privacy_data_request_otps_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: true
            referencedRelation: "privacy_data_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      privacy_data_requests: {
        Row: {
          completed_at: string | null
          created_at: string
          decision_notes: string | null
          id: string
          identity_status: string
          record_reference: string | null
          request_details: string
          request_type: string
          requester_email: string
          requester_name: string
          requester_phone: string | null
          response_file_name: string | null
          response_file_path: string | null
          response_uploaded_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          decision_notes?: string | null
          id?: string
          identity_status?: string
          record_reference?: string | null
          request_details: string
          request_type: string
          requester_email: string
          requester_name: string
          requester_phone?: string | null
          response_file_name?: string | null
          response_file_path?: string | null
          response_uploaded_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          decision_notes?: string | null
          id?: string
          identity_status?: string
          record_reference?: string | null
          request_details?: string
          request_type?: string
          requester_email?: string
          requester_name?: string
          requester_phone?: string | null
          response_file_name?: string | null
          response_file_path?: string | null
          response_uploaded_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      project_artwork_feedback: {
        Row: {
          author_id: string
          body: string
          created_at: string
          id: string
          project_id: string
          review_id: string
          timestamp_seconds: number | null
          x_percent: number | null
          y_percent: number | null
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          created_at?: string
          id?: string
          project_id: string
          review_id: string
          timestamp_seconds?: number | null
          x_percent?: number | null
          y_percent?: number | null
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          project_id?: string
          review_id?: string
          timestamp_seconds?: number | null
          x_percent?: number | null
          y_percent?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "project_artwork_feedback_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "client_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_artwork_feedback_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "project_artwork_reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      project_artwork_reviews: {
        Row: {
          client_comment: string | null
          created_at: string
          created_by: string
          file_name: string
          file_path: string
          id: string
          project_id: string
          reviewed_at: string | null
          status: string
          version: number
        }
        ComputedFields: never
        Insert: {
          client_comment?: string | null
          created_at?: string
          created_by: string
          file_name: string
          file_path: string
          id?: string
          project_id: string
          reviewed_at?: string | null
          status?: string
          version: number
        }
        Update: {
          client_comment?: string | null
          created_at?: string
          created_by?: string
          file_name?: string
          file_path?: string
          id?: string
          project_id?: string
          reviewed_at?: string | null
          status?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "project_artwork_reviews_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "client_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_contracts: {
        Row: {
          accepted_at: string
          accepted_by: string
          business_address: string
          business_name: string
          created_at: string
          customer_email: string
          customer_name: string
          delivery_date: string | null
          id: string
          payment_plan: string
          project_id: string
          project_title: string
          quote_id: string
          scope: string
          terms_snapshot: NonNullable<Json>
          terms_version: string
          total_amount: number
          version: number
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          accepted_by: string
          business_address?: string
          business_name: string
          created_at?: string
          customer_email: string
          customer_name: string
          delivery_date?: string | null
          id?: string
          payment_plan: string
          project_id: string
          project_title: string
          quote_id: string
          scope: string
          terms_snapshot: NonNullable<Json>
          terms_version: string
          total_amount: number
          version: number
        }
        Update: {
          accepted_at?: string
          accepted_by?: string
          business_address?: string
          business_name?: string
          created_at?: string
          customer_email?: string
          customer_name?: string
          delivery_date?: string | null
          id?: string
          payment_plan?: string
          project_id?: string
          project_title?: string
          quote_id?: string
          scope?: string
          terms_snapshot?: NonNullable<Json>
          terms_version?: string
          total_amount?: number
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "project_contracts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "client_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_contracts_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: true
            referencedRelation: "project_quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      project_files: {
        Row: {
          created_at: string
          file_name: string
          id: string
          mime_type: string
          project_id: string
          size_bytes: number
          storage_path: string
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_name: string
          id?: string
          mime_type: string
          project_id: string
          size_bytes: number
          storage_path: string
          uploaded_by: string
        }
        Update: {
          created_at?: string
          file_name?: string
          id?: string
          mime_type?: string
          project_id?: string
          size_bytes?: number
          storage_path?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_files_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "client_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_inbox_preferences: {
        Row: {
          created_at: string
          is_archived: boolean
          is_favorite: boolean
          is_muted: boolean
          is_pinned: boolean
          project_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          is_archived?: boolean
          is_favorite?: boolean
          is_muted?: boolean
          is_pinned?: boolean
          project_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          is_archived?: boolean
          is_favorite?: boolean
          is_muted?: boolean
          is_pinned?: boolean
          project_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_inbox_preferences_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "client_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_meetings: {
        Row: {
          agenda: string
          created_at: string
          created_by: string
          ends_at: string
          id: string
          meeting_channel: string
          meeting_provider: string | null
          meeting_type: string
          meeting_url: string | null
          project_id: string
          starts_at: string
          status: string
          studio_note: string
          timezone: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agenda?: string
          created_at?: string
          created_by: string
          ends_at: string
          id?: string
          meeting_channel?: string
          meeting_provider?: string | null
          meeting_type?: string
          meeting_url?: string | null
          project_id: string
          starts_at: string
          status?: string
          studio_note?: string
          timezone?: string
          title: string
          updated_at?: string
        }
        Update: {
          agenda?: string
          created_at?: string
          created_by?: string
          ends_at?: string
          id?: string
          meeting_channel?: string
          meeting_provider?: string | null
          meeting_type?: string
          meeting_url?: string | null
          project_id?: string
          starts_at?: string
          status?: string
          studio_note?: string
          timezone?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_meetings_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "client_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_message_audit: {
        Row: {
          action: string
          actor_id: string
          created_at: string
          id: string
          message_id: string
          previous_body: string
          project_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id: string
          created_at?: string
          id?: string
          message_id: string
          previous_body: string
          project_id: string
        }
        Update: {
          action?: string
          actor_id?: string
          created_at?: string
          id?: string
          message_id?: string
          previous_body?: string
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_message_audit_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "client_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_message_pins: {
        Row: {
          created_at: string
          id: string
          message_id: string
          pinned_by: string
          project_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message_id: string
          pinned_by: string
          project_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message_id?: string
          pinned_by?: string
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_message_pins_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "project_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_message_pins_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "client_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_message_reactions: {
        Row: {
          created_at: string
          id: string
          message_id: string
          project_id: string
          reaction: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message_id: string
          project_id: string
          reaction: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message_id?: string
          project_id?: string
          reaction?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_message_reactions_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "project_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_message_reactions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "client_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_message_reads: {
        Row: {
          id: string
          message_id: string
          read_at: string
          reader_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          message_id: string
          read_at?: string
          reader_id: string
        }
        Update: {
          id?: string
          message_id?: string
          read_at?: string
          reader_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_message_reads_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "project_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      project_messages: {
        Row: {
          body: string
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          edited_at: string | null
          id: string
          kind: string
          metadata: NonNullable<Json>
          project_id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          edited_at?: string | null
          id?: string
          kind?: string
          metadata?: NonNullable<Json>
          project_id: string
          sender_id: string
        }
        Update: {
          body?: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          edited_at?: string | null
          id?: string
          kind?: string
          metadata?: NonNullable<Json>
          project_id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_messages_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "client_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_milestones: {
        Row: {
          created_at: string
          created_by: string
          description: string
          due_date: string | null
          id: string
          project_id: string
          sort_order: number
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          description?: string
          due_date?: string | null
          id?: string
          project_id: string
          sort_order?: number
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string
          due_date?: string | null
          id?: string
          project_id?: string
          sort_order?: number
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_milestones_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "client_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_payments: {
        Row: {
          amount: number
          checkout_request_id: string | null
          created_at: string
          created_by: string
          id: string
          merchant_request_id: string | null
          mpesa_receipt: string | null
          paid_at: string | null
          payment_method: string
          payment_type: string
          paypal_session_id: string | null
          phone: string | null
          project_id: string
          quote_id: string
          receipt_email_error: string | null
          receipt_email_sent_at: string | null
          receipt_email_status: string
          result_code: string | null
          result_description: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          checkout_request_id?: string | null
          created_at?: string
          created_by: string
          id?: string
          merchant_request_id?: string | null
          mpesa_receipt?: string | null
          paid_at?: string | null
          payment_method?: string
          payment_type: string
          paypal_session_id?: string | null
          phone?: string | null
          project_id: string
          quote_id: string
          receipt_email_error?: string | null
          receipt_email_sent_at?: string | null
          receipt_email_status?: string
          result_code?: string | null
          result_description?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          checkout_request_id?: string | null
          created_at?: string
          created_by?: string
          id?: string
          merchant_request_id?: string | null
          mpesa_receipt?: string | null
          paid_at?: string | null
          payment_method?: string
          payment_type?: string
          paypal_session_id?: string | null
          phone?: string | null
          project_id?: string
          quote_id?: string
          receipt_email_error?: string | null
          receipt_email_sent_at?: string | null
          receipt_email_status?: string
          result_code?: string | null
          result_description?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_payments_paypal_session_id_fkey"
            columns: ["paypal_session_id"]
            isOneToOne: false
            referencedRelation: "paypal_payment_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_payments_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "client_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_payments_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "project_quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      project_quotes: {
        Row: {
          created_at: string
          created_by: string
          delivery_date: string | null
          id: string
          invoice_email_error: string | null
          invoice_email_sent_at: string | null
          invoice_email_status: string
          line_items: NonNullable<Json>
          payment_plan: string
          project_id: string
          responded_at: string | null
          scope: string
          sent_at: string | null
          status: string
          total_amount: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          delivery_date?: string | null
          id?: string
          invoice_email_error?: string | null
          invoice_email_sent_at?: string | null
          invoice_email_status?: string
          line_items?: NonNullable<Json>
          payment_plan: string
          project_id: string
          responded_at?: string | null
          scope: string
          sent_at?: string | null
          status?: string
          total_amount: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          delivery_date?: string | null
          id?: string
          invoice_email_error?: string | null
          invoice_email_sent_at?: string | null
          invoice_email_status?: string
          line_items?: NonNullable<Json>
          payment_plan?: string
          project_id?: string
          responded_at?: string | null
          scope?: string
          sent_at?: string | null
          status?: string
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_quotes_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "client_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_reviews: {
        Row: {
          comment: string
          created_at: string
          customer_id: string
          id: string
          project_id: string
          rating: number
        }
        ComputedFields: never
        Insert: {
          comment?: string
          created_at?: string
          customer_id: string
          id?: string
          project_id: string
          rating: number
        }
        Update: {
          comment?: string
          created_at?: string
          customer_id?: string
          id?: string
          project_id?: string
          rating?: number
        }
        Relationships: [
          {
            foreignKeyName: "project_reviews_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "client_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_updates: {
        Row: {
          created_at: string
          id: string
          note: string
          project_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          note?: string
          project_id: string
          status: string
        }
        Update: {
          created_at?: string
          id?: string
          note?: string
          project_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_updates_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "client_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      public_intake_rate_limits: {
        Row: {
          client_key: string
          request_count: number
          scope: string
          updated_at: string
          window_started_at: string
        }
        ComputedFields: never
        Insert: {
          client_key: string
          request_count?: number
          scope: string
          updated_at?: string
          window_started_at?: string
        }
        Update: {
          client_key?: string
          request_count?: number
          scope?: string
          updated_at?: string
          window_started_at?: string
        }
        Relationships: []
      }
      saved_print_carts: {
        Row: {
          created_at: string
          id: string
          items: NonNullable<Json>
          name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          items: NonNullable<Json>
          name: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          items?: NonNullable<Json>
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      service_enquiries: {
        Row: {
          age_or_guardian_confirmed_at: string | null
          attachments: NonNullable<Json>
          converted_project_id: string | null
          created_at: string
          customer_name: string
          department: string
          details: NonNullable<Json>
          email: string
          id: string
          phone: string
          privacy_acknowledged_at: string | null
          privacy_notice_version: string | null
          service_name: string
          service_slug: string
          status: string
        }
        ComputedFields: never
        Insert: {
          age_or_guardian_confirmed_at?: string | null
          attachments?: NonNullable<Json>
          converted_project_id?: string | null
          created_at?: string
          customer_name: string
          department: string
          details: NonNullable<Json>
          email: string
          id?: string
          phone: string
          privacy_acknowledged_at?: string | null
          privacy_notice_version?: string | null
          service_name: string
          service_slug: string
          status?: string
        }
        Update: {
          age_or_guardian_confirmed_at?: string | null
          attachments?: NonNullable<Json>
          converted_project_id?: string | null
          created_at?: string
          customer_name?: string
          department?: string
          details?: NonNullable<Json>
          email?: string
          id?: string
          phone?: string
          privacy_acknowledged_at?: string | null
          privacy_notice_version?: string | null
          service_name?: string
          service_slug?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_enquiries_converted_project_id_fkey"
            columns: ["converted_project_id"]
            isOneToOne: false
            referencedRelation: "client_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      studio_expenses: {
        Row: {
          amount_kes: number
          category: string
          created_at: string
          created_by: string
          description: string
          id: string
          incurred_on: string
          notes: string
          print_order_id: string | null
          project_id: string | null
          receipt_path: string | null
          supplier_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_kes: number
          category: string
          created_at?: string
          created_by: string
          description: string
          id?: string
          incurred_on?: string
          notes?: string
          print_order_id?: string | null
          project_id?: string | null
          receipt_path?: string | null
          supplier_id?: string | null
          updated_at?: string
        }
        Update: {
          amount_kes?: number
          category?: string
          created_at?: string
          created_by?: string
          description?: string
          id?: string
          incurred_on?: string
          notes?: string
          print_order_id?: string | null
          project_id?: string | null
          receipt_path?: string | null
          supplier_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "studio_expenses_print_order_id_fkey"
            columns: ["print_order_id"]
            isOneToOne: false
            referencedRelation: "print_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "studio_expenses_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "client_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "studio_expenses_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "studio_suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      studio_profile: {
        Row: {
          delivery_zones: string[]
          email: string
          hours: string
          id: number
          location: string
          phone: string
          updated_at: string
          whatsapp_number: string
        }
        ComputedFields: never
        Insert: {
          delivery_zones?: string[]
          email?: string
          hours?: string
          id?: number
          location?: string
          phone?: string
          updated_at?: string
          whatsapp_number?: string
        }
        Update: {
          delivery_zones?: string[]
          email?: string
          hours?: string
          id?: number
          location?: string
          phone?: string
          updated_at?: string
          whatsapp_number?: string
        }
        Relationships: []
      }
      studio_suppliers: {
        Row: {
          category: string
          contact_name: string | null
          created_at: string
          created_by: string
          email: string | null
          id: string
          is_active: boolean
          name: string
          notes: string
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          contact_name?: string | null
          created_at?: string
          created_by: string
          email?: string | null
          id?: string
          is_active?: boolean
          name: string
          notes?: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          category?: string
          contact_name?: string | null
          created_at?: string
          created_by?: string
          email?: string | null
          id?: string
          is_active?: boolean
          name?: string
          notes?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      studio_tasks: {
        Row: {
          assigned_to: string | null
          created_at: string
          created_by: string
          description: string
          due_at: string | null
          id: string
          priority: string
          project_id: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          created_at?: string
          created_by: string
          description?: string
          due_at?: string | null
          id?: string
          priority?: string
          project_id?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          created_at?: string
          created_by?: string
          description?: string
          due_at?: string | null
          id?: string
          priority?: string
          project_id?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "studio_tasks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "client_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      wrapped_themes: {
        Row: {
          status: string
          theme: NonNullable<Json>
          updated_at: string
          year: number
        }
        ComputedFields: never
        Insert: {
          status?: string
          theme: NonNullable<Json>
          updated_at?: string
          year: number
        }
        Update: {
          status?: string
          theme?: NonNullable<Json>
          updated_at?: string
          year?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_project_artwork_feedback: {
        Args: {
          p_body: string
          p_review_id: string
          p_timestamp_seconds?: number
          p_x_percent?: number
          p_y_percent?: number
        }
        Returns: {
          author_id: string
          body: string
          created_at: string
          id: string
          project_id: string
          review_id: string
          timestamp_seconds: number | null
          x_percent: number | null
          y_percent: number | null
        }
        SetofOptions: {
          from: "*"
          to: "project_artwork_feedback"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      admin_customer_lifetime_value: {
        Args: Record<PropertyKey, never>
        Returns: {
          customer_email: string
          first_paid_at: string
          last_paid_at: string
          payment_count: number
          total_collected: number
        }[]
      }
      can_submit_client_request: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      consume_print_artwork_upload_reservations: {
        Args: { p_order_id: string; p_reservations: Json }
        Returns: boolean
      }
      consume_print_delivery_rate_limit: {
        Args: { p_client_key: string }
        Returns: boolean
      }
      consume_public_intake_rate_limit: {
        Args: {
          p_client_key: string
          p_max_requests: number
          p_scope: string
          p_window_seconds: number
        }
        Returns: boolean
      }
      convert_service_enquiry_to_project: {
        Args: { p_enquiry_id: string }
        Returns: Json
      }
      create_project_artwork_review: {
        Args: { p_file_name: string; p_file_path: string; p_project_id: string }
        Returns: {
          id: string
          status: string
          version: number
        }[]
      }
      create_user_notification: {
        Args: {
          p_entity_id?: string
          p_entity_type?: string
          p_href: string
          p_message: string
          p_title: string
          p_user_id: string
        }
        Returns: undefined
      }
      delete_project_message: {
        Args: { p_message_id: string }
        Returns: {
          body: string
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          edited_at: string | null
          id: string
          kind: string
          metadata: NonNullable<Json>
          project_id: string
          sender_id: string
        }
        SetofOptions: {
          from: "*"
          to: "project_messages"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      edit_project_message: {
        Args: { p_body: string; p_message_id: string }
        Returns: {
          body: string
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          edited_at: string | null
          id: string
          kind: string
          metadata: NonNullable<Json>
          project_id: string
          sender_id: string
        }
        SetofOptions: {
          from: "*"
          to: "project_messages"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      finalize_print_order_checkout: {
        Args: {
          p_discount_session_hash?: string
          p_order: Json
          p_reservations: Json
        }
        Returns: Json
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      list_my_print_orders: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          fulfilment_method: string
          items: Json
          order_id: string
          order_number: string
          status: string
          total_amount: number
        }[]
      }
      reschedule_project_meeting: {
        Args: {
          p_agenda: string
          p_ends_at: string
          p_meeting_id: string
          p_starts_at: string
          p_title: string
        }
        Returns: string
      }
      reserve_paypal_print_order_session: {
        Args: {
          p_amount_kes: number
          p_amount_usd: number
          p_customer_email: string
          p_exchange_rate: number
          p_expires_at: string
          p_idempotency_key: string
          p_metadata?: Json
          p_order_id: string
          p_session_id: string
        }
        Returns: string
      }
      reserve_print_artwork_upload: {
        Args: {
          p_file_bytes: number
          p_file_limit: number
          p_identifier_hash: string
        }
        Returns: {
          allowed: boolean
          bytes_used: number
          files_used: number
        }[]
      }
      reserve_print_order_mpesa_payment: {
        Args: { p_order_id: string; p_phone: string }
        Returns: string
      }
      respond_to_project_artwork: {
        Args: { p_comment?: string; p_review_id: string; p_status: string }
        Returns: undefined
      }
      respond_to_project_quote: {
        Args: {
          p_accept: boolean
          p_quote_id: string
          p_terms_accepted?: boolean
        }
        Returns: {
          created_at: string
          created_by: string
          delivery_date: string | null
          id: string
          invoice_email_error: string | null
          invoice_email_sent_at: string | null
          invoice_email_status: string
          line_items: NonNullable<Json>
          payment_plan: string
          project_id: string
          responded_at: string | null
          scope: string
          sent_at: string | null
          status: string
          total_amount: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "project_quotes"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      search_my_print_orders: {
        Args: { p_term: string }
        Returns: {
          created_at: string
          order_id: string
          order_number: string
          status: string
          total_amount: number
        }[]
      }
      send_project_file_message: {
        Args: { p_body: string; p_file_id: string; p_project_id: string }
        Returns: {
          body: string
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          edited_at: string | null
          id: string
          kind: string
          metadata: NonNullable<Json>
          project_id: string
          sender_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "project_messages"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      settle_paypal_print_order: {
        Args: {
          p_amount_usd: number
          p_capture_id: string
          p_session_id: string
        }
        Returns: Json
      }
      settle_print_order_payment: {
        Args: {
          p_amount: number
          p_checkout_request_id: string
          p_merchant_request_id: string
          p_mpesa_receipt?: string
          p_payment_id: string
          p_phone: string
          p_result_code: string
          p_result_description?: string
        }
        Returns: Json
      }
      submit_project_review: {
        Args: { p_comment?: string; p_project_id: string; p_rating: number }
        Returns: {
          comment: string
          created_at: string
          customer_id: string
          id: string
          project_id: string
          rating: number
        }
        SetofOptions: {
          from: "*"
          to: "project_reviews"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      app_role: "admin"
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
    Enums: {
      app_role: ["admin"],
    },
  },
} as const
