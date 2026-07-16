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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      ai_analysis_runs: {
        Row: {
          conversation_id: string | null
          created_at: string
          date_range: unknown
          error: string | null
          filters: Json
          id: string
          message_id: string | null
          model: string
          provider: Database["public"]["Enums"]["ai_provider"]
          question: string
          sample_size: number | null
          status: string
          workspace_id: string
        }
        Insert: {
          conversation_id?: string | null
          created_at?: string
          date_range?: unknown
          error?: string | null
          filters?: Json
          id?: string
          message_id?: string | null
          model: string
          provider: Database["public"]["Enums"]["ai_provider"]
          question: string
          sample_size?: number | null
          status?: string
          workspace_id: string
        }
        Update: {
          conversation_id?: string | null
          created_at?: string
          date_range?: unknown
          error?: string | null
          filters?: Json
          id?: string
          message_id?: string | null
          model?: string
          provider?: Database["public"]["Enums"]["ai_provider"]
          question?: string
          sample_size?: number | null
          status?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_analysis_runs_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ai_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_analysis_runs_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "ai_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_analysis_runs_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_analysis_sources: {
        Row: {
          detail: Json
          id: string
          run_id: string
          source_id: string | null
          source_type: string
          workspace_id: string
        }
        Insert: {
          detail?: Json
          id?: string
          run_id: string
          source_id?: string | null
          source_type: string
          workspace_id: string
        }
        Update: {
          detail?: Json
          id?: string
          run_id?: string
          source_id?: string | null
          source_type?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_analysis_sources_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "ai_analysis_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_analysis_sources_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_conversations: {
        Row: {
          created_at: string
          created_by: string
          id: string
          model: string | null
          provider: Database["public"]["Enums"]["ai_provider"] | null
          title: string
          updated_at: string
          workspace_id: string
        }
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          model?: string | null
          provider?: Database["public"]["Enums"]["ai_provider"] | null
          title?: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          model?: string | null
          provider?: Database["public"]["Enums"]["ai_provider"] | null
          title?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_conversations_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          role: string
          tool_calls: Json | null
          workspace_id: string
        }
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          role: string
          tool_calls?: Json | null
          workspace_id: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          role?: string
          tool_calls?: Json | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ai_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_messages_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_provider_connections: {
        Row: {
          chat_model: string | null
          created_at: string
          created_by: string
          embedding_model: string | null
          encrypted_key: string
          id: string
          import_model: string | null
          is_default: boolean
          key_hint: string
          last_verified_at: string | null
          provider: Database["public"]["Enums"]["ai_provider"]
          updated_at: string
          workspace_id: string
        }
        Insert: {
          chat_model?: string | null
          created_at?: string
          created_by: string
          embedding_model?: string | null
          encrypted_key?: string
          id?: string
          import_model?: string | null
          is_default?: boolean
          key_hint?: string
          last_verified_at?: string | null
          provider: Database["public"]["Enums"]["ai_provider"]
          updated_at?: string
          workspace_id: string
        }
        Update: {
          chat_model?: string | null
          created_at?: string
          created_by?: string
          embedding_model?: string | null
          encrypted_key?: string
          id?: string
          import_model?: string | null
          is_default?: boolean
          key_hint?: string
          last_verified_at?: string | null
          provider?: Database["public"]["Enums"]["ai_provider"]
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_provider_connections_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_events: {
        Row: {
          action: string
          created_at: string
          detail: Json
          entity_id: string | null
          entity_type: string | null
          id: string
          user_id: string | null
          workspace_id: string | null
        }
        Insert: {
          action: string
          created_at?: string
          detail?: Json
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          user_id?: string | null
          workspace_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          detail?: Json
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          user_id?: string | null
          workspace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_events_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_journal_attachments: {
        Row: {
          created_at: string
          file_name: string
          id: string
          journal_id: string
          mime_type: string
          size_bytes: number
          storage_path: string
          workspace_id: string
        }
        Insert: {
          created_at?: string
          file_name: string
          id?: string
          journal_id: string
          mime_type: string
          size_bytes: number
          storage_path: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          file_name?: string
          id?: string
          journal_id?: string
          mime_type?: string
          size_bytes?: number
          storage_path?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_journal_attachments_journal_id_fkey"
            columns: ["journal_id"]
            isOneToOne: false
            referencedRelation: "daily_journals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_journal_attachments_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_journals: {
        Row: {
          created_at: string
          created_by: string
          daily_bias: string | null
          daily_goal: string | null
          daily_rating: number | null
          emotional_state: string | null
          eod_review: string | null
          followed_rules: boolean | null
          id: string
          journal_date: string
          lessons_learned: string | null
          market_conditions: string | null
          premarket_plan: string | null
          tags: string[]
          updated_at: string
          workspace_id: string
        }
        Insert: {
          created_at?: string
          created_by: string
          daily_bias?: string | null
          daily_goal?: string | null
          daily_rating?: number | null
          emotional_state?: string | null
          eod_review?: string | null
          followed_rules?: boolean | null
          id?: string
          journal_date: string
          lessons_learned?: string | null
          market_conditions?: string | null
          premarket_plan?: string | null
          tags?: string[]
          updated_at?: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          created_by?: string
          daily_bias?: string | null
          daily_goal?: string | null
          daily_rating?: number | null
          emotional_state?: string | null
          eod_review?: string | null
          followed_rules?: boolean | null
          id?: string
          journal_date?: string
          lessons_learned?: string | null
          market_conditions?: string | null
          premarket_plan?: string | null
          tags?: string[]
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_journals_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_chunks: {
        Row: {
          chunk_index: number
          chunk_text: string
          created_at: string
          embedding: string | null
          id: string
          metadata: Json
          source_id: string
          source_type: string
          source_version: number
          updated_at: string
          workspace_id: string
        }
        Insert: {
          chunk_index?: number
          chunk_text: string
          created_at?: string
          embedding?: string | null
          id?: string
          metadata?: Json
          source_id: string
          source_type: string
          source_version?: number
          updated_at?: string
          workspace_id: string
        }
        Update: {
          chunk_index?: number
          chunk_text?: string
          created_at?: string
          embedding?: string | null
          id?: string
          metadata?: Json
          source_id?: string
          source_type?: string
          source_version?: number
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_chunks_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_entries: {
        Row: {
          archived_at: string | null
          body: string
          created_at: string
          created_by: string
          current_version: number
          entry_type: Database["public"]["Enums"]["knowledge_entry_type"]
          example_usage: string | null
          id: string
          tags: string[]
          title: string
          updated_at: string
          workspace_id: string
        }
        Insert: {
          archived_at?: string | null
          body?: string
          created_at?: string
          created_by: string
          current_version?: number
          entry_type: Database["public"]["Enums"]["knowledge_entry_type"]
          example_usage?: string | null
          id?: string
          tags?: string[]
          title: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          archived_at?: string | null
          body?: string
          created_at?: string
          created_by?: string
          current_version?: number
          entry_type?: Database["public"]["Enums"]["knowledge_entry_type"]
          example_usage?: string | null
          id?: string
          tags?: string[]
          title?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_entries_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_entry_versions: {
        Row: {
          body: string
          created_at: string
          entry_id: string
          id: string
          title: string
          version: number
          workspace_id: string
        }
        Insert: {
          body: string
          created_at?: string
          entry_id: string
          id?: string
          title: string
          version: number
          workspace_id: string
        }
        Update: {
          body?: string
          created_at?: string
          entry_id?: string
          id?: string
          title?: string
          version?: number
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_entry_versions_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "knowledge_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_entry_versions_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      natural_language_import_records: {
        Row: {
          confidence: number | null
          created_at: string
          id: string
          import_id: string
          parsed: Json
          record_index: number
          source_text_fragment: string | null
          status: string
          trade_id: string | null
          workspace_id: string
        }
        Insert: {
          confidence?: number | null
          created_at?: string
          id?: string
          import_id: string
          parsed: Json
          record_index: number
          source_text_fragment?: string | null
          status?: string
          trade_id?: string | null
          workspace_id: string
        }
        Update: {
          confidence?: number | null
          created_at?: string
          id?: string
          import_id?: string
          parsed?: Json
          record_index?: number
          source_text_fragment?: string | null
          status?: string
          trade_id?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "natural_language_import_records_import_id_fkey"
            columns: ["import_id"]
            isOneToOne: false
            referencedRelation: "natural_language_imports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "natural_language_import_records_trade_id_fkey"
            columns: ["trade_id"]
            isOneToOne: false
            referencedRelation: "trades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "natural_language_import_records_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      natural_language_imports: {
        Row: {
          confirmed_at: string | null
          created_at: string
          created_by: string
          detected_timezone: string | null
          error: string | null
          id: string
          idempotency_key: string | null
          model: string | null
          parsed_result: Json | null
          provider: Database["public"]["Enums"]["ai_provider"] | null
          source_text: string
          status: Database["public"]["Enums"]["import_status"]
          updated_at: string
          workspace_id: string
        }
        Insert: {
          confirmed_at?: string | null
          created_at?: string
          created_by: string
          detected_timezone?: string | null
          error?: string | null
          id?: string
          idempotency_key?: string | null
          model?: string | null
          parsed_result?: Json | null
          provider?: Database["public"]["Enums"]["ai_provider"] | null
          source_text: string
          status?: Database["public"]["Enums"]["import_status"]
          updated_at?: string
          workspace_id: string
        }
        Update: {
          confirmed_at?: string | null
          created_at?: string
          created_by?: string
          detected_timezone?: string | null
          error?: string | null
          id?: string
          idempotency_key?: string | null
          model?: string | null
          parsed_result?: Json | null
          provider?: Database["public"]["Enums"]["ai_provider"] | null
          source_text?: string
          status?: Database["public"]["Enums"]["import_status"]
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "natural_language_imports_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string
          id: string
          onboarded_at: string | null
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string
          id: string
          onboarded_at?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string
          id?: string
          onboarded_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      strategies: {
        Row: {
          archived_at: string | null
          created_at: string
          description: string | null
          id: string
          name: string
          updated_at: string
          workspace_id: string
        }
        Insert: {
          archived_at?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "strategies_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      tags: {
        Row: {
          color: string | null
          created_at: string
          id: string
          name: string
          workspace_id: string
        }
        Insert: {
          color?: string | null
          created_at?: string
          id?: string
          name: string
          workspace_id: string
        }
        Update: {
          color?: string | null
          created_at?: string
          id?: string
          name?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tags_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      trade_attachments: {
        Row: {
          created_at: string
          file_name: string
          id: string
          mime_type: string
          size_bytes: number
          storage_path: string
          trade_id: string
          workspace_id: string
        }
        Insert: {
          created_at?: string
          file_name: string
          id?: string
          mime_type: string
          size_bytes: number
          storage_path: string
          trade_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          file_name?: string
          id?: string
          mime_type?: string
          size_bytes?: number
          storage_path?: string
          trade_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trade_attachments_trade_id_fkey"
            columns: ["trade_id"]
            isOneToOne: false
            referencedRelation: "trades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trade_attachments_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      trade_rule_evaluations: {
        Row: {
          followed: boolean
          note: string | null
          rule_id: string
          trade_id: string
        }
        Insert: {
          followed: boolean
          note?: string | null
          rule_id: string
          trade_id: string
        }
        Update: {
          followed?: boolean
          note?: string | null
          rule_id?: string
          trade_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trade_rule_evaluations_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "trade_rules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trade_rule_evaluations_trade_id_fkey"
            columns: ["trade_id"]
            isOneToOne: false
            referencedRelation: "trades"
            referencedColumns: ["id"]
          },
        ]
      }
      trade_rules: {
        Row: {
          active: boolean
          created_at: string
          id: string
          rule_text: string
          strategy_id: string | null
          updated_at: string
          workspace_id: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          rule_text: string
          strategy_id?: string | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          rule_text?: string
          strategy_id?: string | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trade_rules_strategy_id_fkey"
            columns: ["strategy_id"]
            isOneToOne: false
            referencedRelation: "strategies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trade_rules_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      trade_setup_links: {
        Row: {
          is_primary: boolean
          setup_id: string
          trade_id: string
        }
        Insert: {
          is_primary?: boolean
          setup_id: string
          trade_id: string
        }
        Update: {
          is_primary?: boolean
          setup_id?: string
          trade_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trade_setup_links_setup_id_fkey"
            columns: ["setup_id"]
            isOneToOne: false
            referencedRelation: "trade_setups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trade_setup_links_trade_id_fkey"
            columns: ["trade_id"]
            isOneToOne: false
            referencedRelation: "trades"
            referencedColumns: ["id"]
          },
        ]
      }
      trade_setups: {
        Row: {
          archived_at: string | null
          created_at: string
          description: string | null
          id: string
          name: string
          strategy_id: string | null
          updated_at: string
          workspace_id: string
        }
        Insert: {
          archived_at?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name: string
          strategy_id?: string | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          strategy_id?: string | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trade_setups_strategy_id_fkey"
            columns: ["strategy_id"]
            isOneToOne: false
            referencedRelation: "strategies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trade_setups_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      trade_tag_links: {
        Row: {
          tag_id: string
          trade_id: string
        }
        Insert: {
          tag_id: string
          trade_id: string
        }
        Update: {
          tag_id?: string
          trade_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trade_tag_links_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trade_tag_links_trade_id_fkey"
            columns: ["trade_id"]
            isOneToOne: false
            referencedRelation: "trades"
            referencedColumns: ["id"]
          },
        ]
      }
      trades: {
        Row: {
          account_id: string | null
          confidence: number | null
          created_at: string
          created_by: string
          currency: string
          deleted_at: string | null
          direction: Database["public"]["Enums"]["trade_direction"]
          emotion_before: string | null
          emotion_during: string | null
          entry_price: number | null
          entry_time: string | null
          exit_price: number | null
          exit_time: string | null
          external_trade_id: string | null
          fees: number
          followed_rules: boolean | null
          gross_pnl: number | null
          id: string
          import_id: string | null
          import_source: string | null
          market: string | null
          mistakes: string[]
          net_pnl: number
          notes: string | null
          outcome: Database["public"]["Enums"]["trade_outcome"]
          planned: boolean | null
          position_size: number | null
          r_multiple: number | null
          risk_amount: number | null
          rules_violated: string[]
          stop_price: number | null
          strategy_id: string | null
          symbol: Database["public"]["Enums"]["trade_symbol"]
          target_price: number | null
          trade_date: string
          updated_at: string
          workspace_id: string
        }
        Insert: {
          account_id?: string | null
          confidence?: number | null
          created_at?: string
          created_by: string
          currency?: string
          deleted_at?: string | null
          direction?: Database["public"]["Enums"]["trade_direction"]
          emotion_before?: string | null
          emotion_during?: string | null
          entry_price?: number | null
          entry_time?: string | null
          exit_price?: number | null
          exit_time?: string | null
          external_trade_id?: string | null
          fees?: number
          followed_rules?: boolean | null
          gross_pnl?: number | null
          id?: string
          import_id?: string | null
          import_source?: string | null
          market?: string | null
          mistakes?: string[]
          net_pnl?: number
          notes?: string | null
          outcome?: Database["public"]["Enums"]["trade_outcome"]
          planned?: boolean | null
          position_size?: number | null
          r_multiple?: number | null
          risk_amount?: number | null
          rules_violated?: string[]
          stop_price?: number | null
          strategy_id?: string | null
          symbol: Database["public"]["Enums"]["trade_symbol"]
          target_price?: number | null
          trade_date: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          account_id?: string | null
          confidence?: number | null
          created_at?: string
          created_by?: string
          currency?: string
          deleted_at?: string | null
          direction?: Database["public"]["Enums"]["trade_direction"]
          emotion_before?: string | null
          emotion_during?: string | null
          entry_price?: number | null
          entry_time?: string | null
          exit_price?: number | null
          exit_time?: string | null
          external_trade_id?: string | null
          fees?: number
          followed_rules?: boolean | null
          gross_pnl?: number | null
          id?: string
          import_id?: string | null
          import_source?: string | null
          market?: string | null
          mistakes?: string[]
          net_pnl?: number
          notes?: string | null
          outcome?: Database["public"]["Enums"]["trade_outcome"]
          planned?: boolean | null
          position_size?: number | null
          r_multiple?: number | null
          risk_amount?: number | null
          rules_violated?: string[]
          stop_price?: number | null
          strategy_id?: string | null
          symbol?: Database["public"]["Enums"]["trade_symbol"]
          target_price?: number | null
          trade_date?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trades_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "trading_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trades_strategy_id_fkey"
            columns: ["strategy_id"]
            isOneToOne: false
            referencedRelation: "strategies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trades_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      trading_accounts: {
        Row: {
          archived_at: string | null
          broker: string | null
          created_at: string
          currency: string
          id: string
          is_default: boolean
          name: string
          updated_at: string
          workspace_id: string
        }
        Insert: {
          archived_at?: string | null
          broker?: string | null
          created_at?: string
          currency?: string
          id?: string
          is_default?: boolean
          name: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          archived_at?: string | null
          broker?: string | null
          created_at?: string
          currency?: string
          id?: string
          is_default?: boolean
          name?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trading_accounts_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      user_preferences: {
        Row: {
          ai_include_notes: boolean
          created_at: string
          date_format: string
          default_currency: string
          number_locale: string
          show_weekends: boolean
          timezone: string
          updated_at: string
          user_id: string
          week_starts_on: Database["public"]["Enums"]["week_start"]
        }
        Insert: {
          ai_include_notes?: boolean
          created_at?: string
          date_format?: string
          default_currency?: string
          number_locale?: string
          show_weekends?: boolean
          timezone?: string
          updated_at?: string
          user_id: string
          week_starts_on?: Database["public"]["Enums"]["week_start"]
        }
        Update: {
          ai_include_notes?: boolean
          created_at?: string
          date_format?: string
          default_currency?: string
          number_locale?: string
          show_weekends?: boolean
          timezone?: string
          updated_at?: string
          user_id?: string
          week_starts_on?: Database["public"]["Enums"]["week_start"]
        }
        Relationships: []
      }
      workspace_members: {
        Row: {
          created_at: string
          role: Database["public"]["Enums"]["workspace_role"]
          user_id: string
          workspace_id: string
        }
        Insert: {
          created_at?: string
          role?: Database["public"]["Enums"]["workspace_role"]
          user_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          role?: Database["public"]["Enums"]["workspace_role"]
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_members_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspaces: {
        Row: {
          created_at: string
          id: string
          name: string
          owner_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name?: string
          owner_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      confirm_nl_import: {
        Args: { p_import_id: string; p_records: Json }
        Returns: Json
      }
      delete_own_account: { Args: Record<string, never>; Returns: undefined }
      is_workspace_editor: { Args: { ws: string }; Returns: boolean }
      is_workspace_member: { Args: { ws: string }; Returns: boolean }
      log_audit_event: {
        Args: {
          p_action: string
          p_entity_type?: string
          p_entity_id?: string
          p_detail?: Json
        }
        Returns: undefined
      }
      match_knowledge_chunks: {
        Args: {
          query_embedding: string
          match_count?: number
          min_similarity?: number
        }
        Returns: {
          id: string
          source_type: string
          source_id: string
          chunk_text: string
          metadata: Json
          similarity: number
        }[]
      }
    }
    Enums: {
      ai_provider: "openai" | "anthropic"
      import_status:
        | "draft"
        | "parsed"
        | "reviewing"
        | "confirmed"
        | "partially_confirmed"
        | "discarded"
        | "failed"
      knowledge_entry_type:
        | "strategy_overview"
        | "setup_definition"
        | "acronym"
        | "term"
        | "trading_rule"
        | "checklist"
        | "market_condition"
        | "mistake_definition"
        | "example_trade"
        | "general_note"
      trade_direction: "long" | "short" | "not_applicable"
      trade_symbol: "NAS100" | "US30" | "XAUUSD" | "XAGUSD" | "USOIL"
      trade_outcome:
        | "take_profit"
        | "stop_loss"
        | "partial_profit"
        | "breakeven"
        | "manual_close"
        | "open"
        | "cancelled"
      week_start: "monday" | "sunday" | "saturday"
      workspace_role: "owner" | "admin" | "member" | "viewer"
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
      ai_provider: ["openai", "anthropic"],
      import_status: [
        "draft",
        "parsed",
        "reviewing",
        "confirmed",
        "partially_confirmed",
        "discarded",
        "failed",
      ],
      knowledge_entry_type: [
        "strategy_overview",
        "setup_definition",
        "acronym",
        "term",
        "trading_rule",
        "checklist",
        "market_condition",
        "mistake_definition",
        "example_trade",
        "general_note",
      ],
      trade_direction: ["long", "short", "not_applicable"],
      trade_symbol: ["NAS100", "US30", "XAUUSD", "XAGUSD", "USOIL"],
      trade_outcome: [
        "take_profit",
        "stop_loss",
        "partial_profit",
        "breakeven",
        "manual_close",
        "open",
        "cancelled",
      ],
      week_start: ["monday", "sunday", "saturday"],
      workspace_role: ["owner", "admin", "member", "viewer"],
    },
  },
} as const
