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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      banners: {
        Row: {
          active: boolean
          color: string
          created_at: string
          icon: string
          id: string
          image_path: string | null
          link: string
          sort: number
          style: string
          translations: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          color?: string
          created_at?: string
          icon?: string
          id?: string
          image_path?: string | null
          link?: string
          sort?: number
          style?: string
          translations?: NonNullable<Json>
        }
        Update: {
          active?: boolean
          color?: string
          created_at?: string
          icon?: string
          id?: string
          image_path?: string | null
          link?: string
          sort?: number
          style?: string
          translations?: NonNullable<Json>
        }
        Relationships: []
      }
      binance_payments: {
        Row: {
          created_at: string
          currency: string
          expected_usdt: number
          expires_at: string
          id: string
          local_amount: number
          receiver_id: string
          status: string
          transaction_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency: string
          expected_usdt: number
          expires_at?: string
          id?: string
          local_amount: number
          receiver_id: string
          status?: string
          transaction_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          currency?: string
          expected_usdt?: number
          expires_at?: string
          id?: string
          local_amount?: number
          receiver_id?: string
          status?: string
          transaction_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "binance_payments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      binance_settings: {
        Row: {
          enabled: boolean
          key: string
          receiver_id: string
          rub_per_usdt: number | null
          tmt_per_usdt: number | null
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          key?: string
          receiver_id: string
          rub_per_usdt?: number | null
          tmt_per_usdt?: number | null
        }
        Update: {
          enabled?: boolean
          key?: string
          receiver_id?: string
          rub_per_usdt?: number | null
          tmt_per_usdt?: number | null
        }
        Relationships: []
      }
      exchange_rates: {
        Row: {
          active: boolean
          chain: string
          created_at: string
          from_code: string
          id: string
          max_amount: number | null
          min_amount: number
          note: string
          rate: number
          sort: number
          to_code: string
          translations: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          chain?: string
          created_at?: string
          from_code: string
          id?: string
          max_amount?: number | null
          min_amount?: number
          note?: string
          rate?: number
          sort?: number
          to_code: string
          translations?: NonNullable<Json>
        }
        Update: {
          active?: boolean
          chain?: string
          created_at?: string
          from_code?: string
          id?: string
          max_amount?: number | null
          min_amount?: number
          note?: string
          rate?: number
          sort?: number
          to_code?: string
          translations?: NonNullable<Json>
        }
        Relationships: []
      }
      exchange_requests: {
        Row: {
          admin_note: string
          amount: number
          chain: string
          created_at: string
          details: string
          from_code: string
          id: string
          rate: number
          rate_id: string | null
          receive_amount: number
          status: string
          to_code: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string
          amount: number
          chain?: string
          created_at?: string
          details?: string
          from_code: string
          id?: string
          rate: number
          rate_id?: string | null
          receive_amount: number
          status?: string
          to_code: string
          user_id: string
        }
        Update: {
          admin_note?: string
          amount?: number
          chain?: string
          created_at?: string
          details?: string
          from_code?: string
          id?: string
          rate?: number
          rate_id?: string | null
          receive_amount?: number
          status?: string
          to_code?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exchange_requests_rate_id_fkey"
            columns: ["rate_id"]
            isOneToOne: false
            referencedRelation: "exchange_rates"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          body: string | null
          channel: string
          created_at: string
          id: string
          image_path: string | null
          sender_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          channel: string
          created_at?: string
          id?: string
          image_path?: string | null
          sender_id: string
          user_id: string
        }
        Update: {
          body?: string | null
          channel?: string
          created_at?: string
          id?: string
          image_path?: string | null
          sender_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          admin_note: string
          created_at: string
          currency: string
          customer_note: string
          delivered_at: string | null
          delivery_content: string | null
          id: string
          price: number
          product_id: string | null
          product_title: string
          status: string
          user_id: string
          variant_id: string | null
          variant_label: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string
          created_at?: string
          currency: string
          customer_note?: string
          delivered_at?: string | null
          delivery_content?: string | null
          id?: string
          price: number
          product_id?: string | null
          product_title: string
          status?: string
          user_id: string
          variant_id?: string | null
          variant_label: string
        }
        Update: {
          admin_note?: string
          created_at?: string
          currency?: string
          customer_note?: string
          delivered_at?: string | null
          delivery_content?: string | null
          id?: string
          price?: number
          product_id?: string | null
          product_title?: string
          status?: string
          user_id?: string
          variant_id?: string | null
          variant_label?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      plans: {
        Row: {
          active: boolean
          badge: string
          color: string
          countries: string
          created_at: string
          description: string
          duration_days: number
          features: string
          id: string
          is_trial: boolean
          price_rub: number
          price_tmt: number
          sort: number
          title: string
          traffic_gb_month: number
          translations: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          badge?: string
          color?: string
          countries?: string
          created_at?: string
          description?: string
          duration_days: number
          features?: string
          id?: string
          is_trial?: boolean
          price_rub: number
          price_tmt: number
          sort?: number
          title: string
          traffic_gb_month?: number
          translations?: NonNullable<Json>
        }
        Update: {
          active?: boolean
          badge?: string
          color?: string
          countries?: string
          created_at?: string
          description?: string
          duration_days?: number
          features?: string
          id?: string
          is_trial?: boolean
          price_rub?: number
          price_tmt?: number
          sort?: number
          title?: string
          traffic_gb_month?: number
          translations?: NonNullable<Json>
        }
        Relationships: []
      }
      product_stock: {
        Row: {
          content: string
          created_at: string
          id: string
          order_id: string | null
          variant_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          order_id?: string | null
          variant_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          order_id?: string | null
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_stock_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_stock_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variants: {
        Row: {
          active: boolean
          created_at: string
          id: string
          label: string
          price_rub: number
          price_tmt: number
          product_id: string
          sale_price_rub: number
          sale_price_tmt: number
          sort: number
          translations: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          label: string
          price_rub?: number
          price_tmt?: number
          product_id: string
          sale_price_rub?: number
          sale_price_tmt?: number
          sort?: number
          translations?: NonNullable<Json>
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          label?: string
          price_rub?: number
          price_tmt?: number
          product_id?: string
          sale_price_rub?: number
          sale_price_tmt?: number
          sort?: number
          translations?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          active: boolean
          badge: string
          category: string
          color: string
          created_at: string
          delivery: string
          description: string
          id: string
          image_path: string | null
          needs_note: boolean
          note_label: string
          sort: number
          title: string
          translations: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          badge?: string
          category?: string
          color?: string
          created_at?: string
          delivery?: string
          description?: string
          id?: string
          image_path?: string | null
          needs_note?: boolean
          note_label?: string
          sort?: number
          title: string
          translations?: NonNullable<Json>
        }
        Update: {
          active?: boolean
          badge?: string
          category?: string
          color?: string
          created_at?: string
          delivery?: string
          description?: string
          id?: string
          image_path?: string | null
          needs_note?: boolean
          note_label?: string
          sort?: number
          title?: string
          translations?: NonNullable<Json>
        }
        Relationships: []
      }
      profiles: {
        Row: {
          balance_rub: number
          balance_tmt: number
          created_at: string
          id: string
          last_seen: string
          tg_username: string | null
          trial_used: boolean
          username: string
        }
        ComputedFields: never
        Insert: {
          balance_rub?: number
          balance_tmt?: number
          created_at?: string
          id: string
          last_seen?: string
          tg_username?: string | null
          trial_used?: boolean
          username: string
        }
        Update: {
          balance_rub?: number
          balance_tmt?: number
          created_at?: string
          id?: string
          last_seen?: string
          tg_username?: string | null
          trial_used?: boolean
          username?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          enabled: boolean
          key: string
          text_value: string | null
          updated_at: string
          value: number | null
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          key: string
          text_value?: string | null
          updated_at?: string
          value?: number | null
        }
        Update: {
          enabled?: boolean
          key?: string
          text_value?: string | null
          updated_at?: string
          value?: number | null
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          config: string | null
          created_at: string
          currency: string
          expires_at: string
          id: string
          is_gift: boolean
          plan_id: string | null
          plan_title: string
          price: number
          starts_at: string
          traffic_gb_month: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          config?: string | null
          created_at?: string
          currency: string
          expires_at: string
          id?: string
          is_gift?: boolean
          plan_id?: string | null
          plan_title: string
          price: number
          starts_at?: string
          traffic_gb_month: number
          user_id: string
        }
        Update: {
          config?: string | null
          created_at?: string
          currency?: string
          expires_at?: string
          id?: string
          is_gift?: boolean
          plan_id?: string | null
          plan_title?: string
          price?: number
          starts_at?: string
          traffic_gb_month?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      telegram_admin_updates: {
        Row: {
          created_at: string
          result: NonNullable<Json>
          update_id: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          result: NonNullable<Json>
          update_id: number
        }
        Update: {
          created_at?: string
          result?: NonNullable<Json>
          update_id?: number
        }
        Relationships: []
      }
      topups: {
        Row: {
          admin_note: string | null
          amount: number
          created_at: string
          id: string
          method: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          amount: number
          created_at?: string
          id?: string
          method: string
          status?: string
          user_id: string
        }
        Update: {
          admin_note?: string | null
          amount?: number
          created_at?: string
          id?: string
          method?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "topups_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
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
      admin_adjust_balance: {
        Args: { p_amount: number; p_currency: string; p_user: string }
        Returns: undefined
      }
      admin_cancel_order: {
        Args: { p_note?: string; p_order: string }
        Returns: undefined
      }
      admin_deliver_order: {
        Args: { p_content: string; p_order: string }
        Returns: undefined
      }
      admin_gift_plan: {
        Args: { p_currency: string; p_plan: string; p_user: string }
        Returns: string
      }
      approve_topup: { Args: { p_id: string }; Returns: undefined }
      buy_plan: {
        Args: { p_currency: string; p_plan: string }
        Returns: string
      }
      buy_product: {
        Args: { p_currency: string; p_note?: string; p_variant: string }
        Returns: string
      }
      complete_binance_payment: {
        Args: {
          p_id: string
          p_receiver: string
          p_time: string
          p_transaction: string
          p_usdt: number
        }
        Returns: undefined
      }
      create_binance_payment: {
        Args: { p_amount: number; p_currency: string }
        Returns: {
          created_at: string
          currency: string
          expected_usdt: number
          expires_at: string
          id: string
          local_amount: number
          receiver_id: string
          status: string
          transaction_id: string | null
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "binance_payments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_exchange_request: {
        Args: { p_amount: number; p_details: string; p_rate: string }
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      product_stock_counts: {
        Args: Record<PropertyKey, never>
        Returns: {
          available: number
          variant_id: string
        }[]
      }
      support_last_seen: { Args: Record<PropertyKey, never>; Returns: string }
      telegram_admin_action: {
        Args: {
          p_action: string
          p_admin: string
          p_data: Json
          p_update: number
        }
        Returns: Json
      }
      telegram_plan_action: {
        Args: { p_admin: string; p_data: Json; p_id: string; p_update: number }
        Returns: Json
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
