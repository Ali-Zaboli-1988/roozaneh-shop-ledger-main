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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      customers: {
        Row: {
          address: string
          city: string
          created_at: string
          id: string
          instagram: string
          is_sample: boolean
          name: string
          note: string
          phone: string
          postal_code: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          city?: string
          created_at?: string
          id?: string
          instagram?: string
          is_sample?: boolean
          name: string
          note?: string
          phone?: string
          postal_code?: string
          user_id?: string
        }
        Update: {
          address?: string
          city?: string
          created_at?: string
          id?: string
          instagram?: string
          is_sample?: boolean
          name?: string
          note?: string
          phone?: string
          postal_code?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "customers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      invoice_items: {
        Row: {
          id: string
          invoice_id: string
          position: number
          quantity: number
          title: string
          unit_price: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          invoice_id: string
          position?: number
          quantity?: number
          title: string
          unit_price?: number
          user_id?: string
        }
        Update: {
          id?: string
          invoice_id?: string
          position?: number
          quantity?: number
          title?: string
          unit_price?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoice_items_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoice_items_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          carrier: string
          claimed_at: string | null
          created_at: string
          customer_id: string | null
          customer_name: string
          delivered_at: string | null
          discount: number
          id: string
          is_sample: boolean
          note: string
          number: number
          paid_at: string | null
          payment_ref: string
          public_token: string
          ship_status: string
          shipped_at: string | null
          shipping_fee: number
          status: string
          subtotal: number
          total: number | null
          tracking_code: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          carrier?: string
          claimed_at?: string | null
          created_at?: string
          customer_id?: string | null
          customer_name: string
          delivered_at?: string | null
          discount?: number
          id?: string
          is_sample?: boolean
          note?: string
          number: number
          paid_at?: string | null
          payment_ref?: string
          public_token?: string
          ship_status?: string
          shipped_at?: string | null
          shipping_fee?: number
          status?: string
          subtotal?: number
          total?: never
          tracking_code?: string
          user_id?: string
        }
        Update: {
          carrier?: string
          claimed_at?: string | null
          created_at?: string
          customer_id?: string | null
          customer_name?: string
          delivered_at?: string | null
          discount?: number
          id?: string
          is_sample?: boolean
          note?: string
          number?: number
          paid_at?: string | null
          payment_ref?: string
          public_token?: string
          ship_status?: string
          shipped_at?: string | null
          shipping_fee?: number
          status?: string
          subtotal?: number
          total?: never
          tracking_code?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoices_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers_with_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          created_at: string
          id: string
          is_sample: boolean
          name: string
          price: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_sample?: boolean
          name: string
          price?: number
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_sample?: boolean
          name?: string
          price?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          card_holder: string
          card_number: string
          created_at: string
          default_shipping_fee: number
          id: string
          instagram: string
          invoice_footer: string
          next_invoice_number: number
          phone: string
          sheba: string
          shop_name: string
        }
        ComputedFields: never
        Insert: {
          card_holder?: string
          card_number?: string
          created_at?: string
          default_shipping_fee?: number
          id?: string
          instagram?: string
          invoice_footer?: string
          next_invoice_number?: number
          phone?: string
          sheba?: string
          shop_name?: string
        }
        Update: {
          card_holder?: string
          card_number?: string
          created_at?: string
          default_shipping_fee?: number
          id?: string
          instagram?: string
          invoice_footer?: string
          next_invoice_number?: number
          phone?: string
          sheba?: string
          shop_name?: string
        }
        Relationships: []
      }
    }
    Views: {
      customers_with_stats: {
        Row: {
          address: string | null
          city: string | null
          created_at: string | null
          due_total: number | null
          id: string | null
          instagram: string | null
          invoice_count: number | null
          is_sample: boolean | null
          last_invoice_at: string | null
          name: string | null
          note: string | null
          paid_total: number | null
          phone: string | null
          postal_code: string | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "customers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      add_sample_data: { Args: Record<PropertyKey, never>; Returns: undefined }
      clear_sample_data: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      create_invoice: {
        Args: {
          p_customer_id: string
          p_discount: number
          p_items: Json
          p_note: string
          p_shipping_fee: number
        }
        Returns: string
      }
      dashboard: { Args: Record<PropertyKey, never>; Returns: Json }
      public_claim_payment: {
        Args: { p_ref: string; p_token: string }
        Returns: boolean
      }
      public_invoice: { Args: { p_token: string }; Returns: Json }
      sales_report: { Args: { p_from: string; p_to: string }; Returns: Json }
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
