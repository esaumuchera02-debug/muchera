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
          created_at: string
          email: string
          expires_at: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          code_hash: string
          created_at?: string
          email: string
          expires_at: string
          verified_at?: string | null
        }
        Update: {
          attempts?: number
          code_hash?: string
          created_at?: string
          email?: string
          expires_at?: string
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
          order_id: string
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
          order_id?: string
          paid_at?: string | null
          phone?: string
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
          status?: string
          updated_at?: string
        }
        Relationships: []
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
          payment_type: string
          phone: string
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
          payment_type: string
          phone: string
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
          payment_type?: string
          phone?: string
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
        Relationships: []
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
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
      send_project_file_message: {
        Args: { p_body: string; p_file_id: string; p_project_id: string }
        Returns: {
          body: string
          created_at: string
          id: string
          kind: string
          metadata: Json
          project_id: string
          sender_id: string
        }[]
      }
      project_message_email_enabled: {
        Args: { p_user_id: string }
        Returns: boolean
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
      respond_to_project_artwork: {
        Args: { p_comment?: string; p_review_id: string; p_status: string }
        Returns: undefined
      }
      respond_to_project_quote: {
        Args: { p_accept: boolean; p_quote_id: string }
        Returns: {
          created_at: string
          created_by: string
          delivery_date: string | null
          id: string
          invoice_email_error: string | null
          invoice_email_sent_at: string | null
          invoice_email_status: string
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
