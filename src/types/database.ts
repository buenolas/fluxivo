export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      attachments: {
        Row: {
          content_type: string
          created_at: string
          file_name: string
          id: string
          removed_at: string | null
          size_bytes: number
          space_id: string
          storage_path: string
          transaction_id: string
          uploaded_by: string
        }
        Insert: {
          content_type: string
          created_at?: string
          file_name: string
          id?: string
          removed_at?: string | null
          size_bytes: number
          space_id: string
          storage_path: string
          transaction_id: string
          uploaded_by: string
        }
        Update: {
          content_type?: string
          created_at?: string
          file_name?: string
          id?: string
          removed_at?: string | null
          size_bytes?: number
          space_id?: string
          storage_path?: string
          transaction_id?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "attachments_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attachments_transaction_space_fkey"
            columns: ["transaction_id", "space_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id", "space_id"]
          },
          {
            foreignKeyName: "attachments_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_events: {
        Row: {
          action: string
          actor_id: string | null
          after_data: Json | null
          before_data: Json | null
          created_at: string
          entity_id: string
          entity_type: string
          id: number
          space_id: string
        }
        Insert: {
          action: string
          actor_id?: string | null
          after_data?: Json | null
          before_data?: Json | null
          created_at?: string
          entity_id: string
          entity_type: string
          id?: never
          space_id: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          after_data?: Json | null
          before_data?: Json | null
          created_at?: string
          entity_id?: string
          entity_type?: string
          id?: never
          space_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_events_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      budget_items: {
        Row: {
          archived_at: string | null
          created_at: string
          created_by: string
          id: string
          name: string
          planned_amount_cents: number
          sort_order: number
          space_id: string
          target_date: string | null
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          created_at?: string
          created_by: string
          id?: string
          name: string
          planned_amount_cents: number
          sort_order?: number
          space_id: string
          target_date?: string | null
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          created_by?: string
          id?: string
          name?: string
          planned_amount_cents?: number
          sort_order?: number
          space_id?: string
          target_date?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "budget_items_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "budget_items_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      invitations: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string
          last_sent_at: string
          revoked_at: string | null
          role: Database["public"]["Enums"]["member_role"]
          space_id: string
          token_hash: string
        }
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by: string
          last_sent_at?: string
          revoked_at?: string | null
          role: Database["public"]["Enums"]["member_role"]
          space_id: string
          token_hash: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string
          last_sent_at?: string
          revoked_at?: string | null
          role?: Database["public"]["Enums"]["member_role"]
          space_id?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitations_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitations_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          created_at: string
          email_deadlines: boolean
          email_goal_achieved: boolean
          email_invitations: boolean
          email_removals: boolean
          email_role_changes: boolean
          email_transactions: boolean
          email_weekly_summary: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          email_deadlines?: boolean
          email_goal_achieved?: boolean
          email_invitations?: boolean
          email_removals?: boolean
          email_role_changes?: boolean
          email_transactions?: boolean
          email_weekly_summary?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email_deadlines?: boolean
          email_goal_achieved?: boolean
          email_invitations?: boolean
          email_removals?: boolean
          email_role_changes?: boolean
          email_transactions?: boolean
          email_weekly_summary?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          action_url: string | null
          body: string
          created_at: string
          expires_at: string | null
          id: string
          read_at: string | null
          space_id: string | null
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        Insert: {
          action_url?: string | null
          body: string
          created_at?: string
          expires_at?: string | null
          id?: string
          read_at?: string | null
          space_id?: string | null
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        Update: {
          action_url?: string | null
          body?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          read_at?: string | null
          space_id?: string | null
          title?: string
          type?: Database["public"]["Enums"]["notification_type"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_path: string | null
          created_at: string
          full_name: string
          id: string
          locale: string
          timezone: string
          updated_at: string
        }
        Insert: {
          avatar_path?: string | null
          created_at?: string
          full_name: string
          id: string
          locale?: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          avatar_path?: string | null
          created_at?: string
          full_name?: string
          id?: string
          locale?: string
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      space_members: {
        Row: {
          display_name_snapshot: string
          expected_contribution_cents: number | null
          id: string
          joined_at: string
          removed_at: string | null
          role: Database["public"]["Enums"]["member_role"]
          space_id: string
          user_id: string
        }
        Insert: {
          display_name_snapshot: string
          expected_contribution_cents?: number | null
          id?: string
          joined_at?: string
          removed_at?: string | null
          role: Database["public"]["Enums"]["member_role"]
          space_id: string
          user_id: string
        }
        Update: {
          display_name_snapshot?: string
          expected_contribution_cents?: number | null
          id?: string
          joined_at?: string
          removed_at?: string | null
          role?: Database["public"]["Enums"]["member_role"]
          space_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "space_members_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "space_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      spaces: {
        Row: {
          archived_at: string | null
          created_at: string
          created_by: string
          currency: string
          description: string | null
          finalized_at: string | null
          icon: string | null
          id: string
          image_path: string | null
          name: string
          status: Database["public"]["Enums"]["space_status"]
          target_amount_cents: number
          target_date: string | null
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          created_at?: string
          created_by: string
          currency: string
          description?: string | null
          finalized_at?: string | null
          icon?: string | null
          id?: string
          image_path?: string | null
          name: string
          status?: Database["public"]["Enums"]["space_status"]
          target_amount_cents: number
          target_date?: string | null
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          created_by?: string
          currency?: string
          description?: string | null
          finalized_at?: string | null
          icon?: string | null
          id?: string
          image_path?: string | null
          name?: string
          status?: Database["public"]["Enums"]["space_status"]
          target_amount_cents?: number
          target_date?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "spaces_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          amount_cents: number
          budget_item_id: string | null
          cancellation_reason: string | null
          cancelled_at: string | null
          confirmed_date: string | null
          contributor_member_id: string | null
          created_at: string
          created_by: string
          description: string
          external_contributor_name: string | null
          id: string
          paid_by_member_id: string | null
          payment_method: string
          planned_date: string | null
          space_id: string
          status: Database["public"]["Enums"]["transaction_status"]
          type: Database["public"]["Enums"]["transaction_type"]
          updated_at: string
        }
        Insert: {
          amount_cents: number
          budget_item_id?: string | null
          cancellation_reason?: string | null
          cancelled_at?: string | null
          confirmed_date?: string | null
          contributor_member_id?: string | null
          created_at?: string
          created_by: string
          description: string
          external_contributor_name?: string | null
          id?: string
          paid_by_member_id?: string | null
          payment_method: string
          planned_date?: string | null
          space_id: string
          status: Database["public"]["Enums"]["transaction_status"]
          type: Database["public"]["Enums"]["transaction_type"]
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          budget_item_id?: string | null
          cancellation_reason?: string | null
          cancelled_at?: string | null
          confirmed_date?: string | null
          contributor_member_id?: string | null
          created_at?: string
          created_by?: string
          description?: string
          external_contributor_name?: string | null
          id?: string
          paid_by_member_id?: string | null
          payment_method?: string
          planned_date?: string | null
          space_id?: string
          status?: Database["public"]["Enums"]["transaction_status"]
          type?: Database["public"]["Enums"]["transaction_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "transactions_budget_item_space_fkey"
            columns: ["budget_item_id", "space_id"]
            isOneToOne: false
            referencedRelation: "budget_items"
            referencedColumns: ["id", "space_id"]
          },
          {
            foreignKeyName: "transactions_contributor_member_space_fkey"
            columns: ["contributor_member_id", "space_id"]
            isOneToOne: false
            referencedRelation: "space_members"
            referencedColumns: ["id", "space_id"]
          },
          {
            foreignKeyName: "transactions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_paid_by_member_space_fkey"
            columns: ["paid_by_member_id", "space_id"]
            isOneToOne: false
            referencedRelation: "space_members"
            referencedColumns: ["id", "space_id"]
          },
          {
            foreignKeyName: "transactions_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      shared_profiles: {
        Row: {
          avatar_path: string | null
          full_name: string | null
          id: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      accept_invitation: { Args: { p_token: string }; Returns: string }
      confirm_transaction: {
        Args: { p_space_id: string; p_transaction_id: string }
        Returns: undefined
      }
      create_invitation: {
        Args: {
          p_email: string
          p_role: Database["public"]["Enums"]["member_role"]
          p_space_id: string
        }
        Returns: {
          invitation_id: string
          token: string
        }[]
      }
      create_space: {
        Args: {
          p_currency: string
          p_description?: string
          p_icon?: string
          p_image_path?: string
          p_name: string
          p_target_amount_cents: number
          p_target_date?: string
        }
        Returns: string
      }
      finish_email_delivery: {
        Args: {
          p_error?: string
          p_outbox_id: number
          p_provider_message_id?: string
          p_success: boolean
        }
        Returns: undefined
      }
      finish_invitation_email: {
        Args: {
          p_error?: string
          p_outbox_id: number
          p_provider_message_id?: string
          p_success: boolean
        }
        Returns: undefined
      }
      get_invitation_email_outbox: {
        Args: { p_invitation_id: string }
        Returns: number
      }
      get_invitation_preview: {
        Args: { p_token: string }
        Returns: {
          expires_at: string
          inviter_name: string
          recipient_hint: string
          role: Database["public"]["Enums"]["member_role"]
          space_name: string
          state: string
        }[]
      }
      list_my_pending_invitations: {
        Args: never
        Returns: {
          expires_at: string
          invitation_id: string
          inviter_name: string
          role: Database["public"]["Enums"]["member_role"]
          space_id: string
          space_name: string
        }[]
      }
      list_pending_transactional_emails: {
        Args: { p_space_id: string }
        Returns: {
          outbox_id: number
        }[]
      }
      prepare_invitation_email: {
        Args: { p_outbox_id: number; p_token: string }
        Returns: {
          attempt: number
          event_type: string
          expires_at: string
          invitation_role: Database["public"]["Enums"]["member_role"]
          inviter_name: string
          outbox_id: number
          recipient: string
          space_name: string
        }[]
      }
      prepare_transactional_email: {
        Args: { p_outbox_id: number }
        Returns: {
          attempt: number
          event_type: string
          outbox_id: number
          payload: Json
          recipient: string
        }[]
      }
      record_email_delivery: {
        Args: {
          p_auth_user_id: string
          p_message_kind: string
          p_outbox_id: number
          p_provider_message_id: string
          p_recipient: string
          p_source: string
        }
        Returns: number
      }
      record_email_delivery_event: {
        Args: {
          p_event_type: string
          p_occurred_at: string
          p_provider_message_id: string
          p_reason?: string
        }
        Returns: undefined
      }
      remove_member: { Args: { p_member_id: string }; Returns: string }
      resend_invitation: {
        Args: { p_invitation_id: string }
        Returns: {
          invitation_id: string
          token: string
        }[]
      }
      revoke_invitation: { Args: { p_invitation_id: string }; Returns: string }
      transition_space_status: {
        Args: {
          p_space_id: string
          p_status: Database["public"]["Enums"]["space_status"]
        }
        Returns: string
      }
      update_member_role: {
        Args: {
          p_member_id: string
          p_role: Database["public"]["Enums"]["member_role"]
        }
        Returns: string
      }
    }
    Enums: {
      member_role: "owner" | "collaborator" | "viewer"
      notification_type:
        | "invitation"
        | "transaction"
        | "budget"
        | "deadline"
        | "status"
        | "system"
      space_status:
        | "planning"
        | "active"
        | "achieved"
        | "finalized"
        | "archived"
      transaction_status: "planned" | "pending" | "confirmed" | "cancelled"
      transaction_type: "income" | "expense"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      member_role: ["owner", "collaborator", "viewer"],
      notification_type: [
        "invitation",
        "transaction",
        "budget",
        "deadline",
        "status",
        "system",
      ],
      space_status: ["planning", "active", "achieved", "finalized", "archived"],
      transaction_status: ["planned", "pending", "confirmed", "cancelled"],
      transaction_type: ["income", "expense"],
    },
  },
} as const

