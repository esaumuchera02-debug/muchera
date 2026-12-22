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
          artwork_files: NonNullable<Json>
          company_name: string | null
          created_at: string
          customer_email: string
          customer_name: string
          customer_phone: string
          delivery_address: string | null
          delivery_distance_km: number | null
          delivery_fee: number
          delivery_notes: string | null
          delivery_zone: string | null
          etims_requested: boolean
          fulfilment_method: string
          id: string
          items: NonNullable<Json>
          kra_pin: string | null
          offers_opt_in: boolean
          order_number: string
          paid_at: string | null
          payment_phone: string | null
          preferred_date: string | null
          status: string
          subtotal: number
          total_amount: number
          turnaround: string
          turnaround_fee: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          artwork_files?: NonNullable<Json>
          company_name?: string | null
          created_at?: string
          customer_email: string
          customer_name: string
          customer_phone: string
          delivery_address?: string | null
          delivery_distance_km?: number | null
          delivery_fee?: number
          delivery_notes?: string | null
          delivery_zone?: string | null
          etims_requested?: boolean
          fulfilment_method: string
          id?: string
          items: NonNullable<Json>
          kra_pin?: string | null
          offers_opt_in?: boolean
          order_number: string
          paid_at?: string | null
          payment_phone?: string | null
          preferred_date?: string | null
          status?: string
          subtotal: number
          total_amount: number
          turnaround: string
          turnaround_fee?: number
          updated_at?: string
        }
        Update: {
          artwork_files?: NonNullable<Json>
          company_name?: string | null
          created_at?: string
          customer_email?: string
          customer_name?: string
          customer_phone?: string
          delivery_address?: string | null
          delivery_distance_km?: number | null
          delivery_fee?: number
          delivery_notes?: string | null
          delivery_zone?: string | null
          etims_requested?: boolean
          fulfilment_method?: string
          id?: string
          items?: NonNullable<Json>
          kra_pin?: string | null
          offers_opt_in?: boolean
          order_number?: string
          paid_at?: string | null
          payment_phone?: string | null
          preferred_date?: string | null
          status?: string
          subtotal?: number
          total_amount?: number
          turnaround?: string
          turnaround_fee?: number
          updated_at?: string
        }
        Relationships: []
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
      service_enquiries: {
        Row: {
          attachments: NonNullable<Json>
          created_at: string
          customer_name: string
          department: string
          details: NonNullable<Json>
          email: string
          id: string
          phone: string
          service_name: string
          service_slug: string
          status: string
        }
        ComputedFields: never
        Insert: {
          attachments?: NonNullable<Json>
          created_at?: string
          customer_name: string
          department: string
          details: NonNullable<Json>
          email: string
          id?: string
          phone: string
          service_name: string
          service_slug: string
          status?: string
        }
        Update: {
          attachments?: NonNullable<Json>
          created_at?: string
          customer_name?: string
          department?: string
          details?: NonNullable<Json>
          email?: string
          id?: string
          phone?: string
          service_name?: string
          service_slug?: string
          status?: string
        }
        Relationships: []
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
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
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
