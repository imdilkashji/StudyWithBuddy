/**
 * FLUX Code Visualizer Type Definitions
 * Complete schema for step-by-step code execution tracing, memory grids, and pedagogical state.
 */

export type CodeLanguage = 'c' | 'python';

export interface VariableChange {
  name: string;
  previous_value?: string | null;
  new_value: string;
  change_type: 'initialization' | 'update' | 'out_of_scope';
}

export interface VariableInfo {
  name: string;
  type: string;
  value: string;
  is_initialized: boolean;
  scope: string;
  changed: boolean;
  previous_value?: string | null;
}

export interface SubEvaluation {
  expression: string;
  value: string;
}

export interface ExpressionBreakdown {
  source_expression: string;
  substituted_expression?: string | null;
  sub_evaluations?: SubEvaluation[];
  result: string;
}

export interface ConditionEvaluation {
  expression: string;
  evaluated_truth: boolean;
  explanation: string;
}

export interface StackFrame {
  function: string;
  line: number;
  depth: number;
  args?: Record<string, string>;
  locals?: Record<string, string>;
}

export interface TraceEvent {
  step: number;
  kind:
    | 'line'
    | 'variable_change'
    | 'condition'
    | 'loop_iteration'
    | 'function_call'
    | 'function_return'
    | 'output'
    | 'input'
    | 'input_wait'
    | 'exception'
    | 'program_exit';
  line: number;
  col?: number | null;
  function: string;
  depth: number;
  variables: Record<string, VariableInfo>;
  changes: VariableChange[];
  stdout_chunk?: string | null;
  stderr_chunk?: string | null;
  accumulated_stdout: string;
  expression_breakdown?: ExpressionBreakdown | null;
  condition?: ConditionEvaluation | null;
  explanation?: string | null;
  loop_info?: Record<string, any> | null;
  call_stack: StackFrame[];
  return_value?: string | null;
}

export interface Diagnostic {
  stage: 'syntax' | 'compilation' | 'runtime' | 'limit' | 'system';
  severity: 'error' | 'warning' | 'info';
  message: string;
  line?: number | null;
  col?: number | null;
}

export interface InputPromptInfo {
  line: number;
  prompt_stdout: string;
  variable_name?: string | null;
  format_spec?: string | null;
  consumed_tokens_count: number;
}

export interface InputInteraction {
  prompt?: string;
  response?: string;
  lineno?: number;
}

export interface TraceResponse {
  trace_id: string;
  language: CodeLanguage;
  status: 'completed' | 'failed' | 'limit_reached' | 'timeout' | 'awaiting_input';
  exit_code?: number | null;
  stdout: string;
  stderr: string;
  events: TraceEvent[];
  diagnostics: Diagnostic[];
  total_steps: number;
  execution_time_ms: number;
  truncated: boolean;
  message?: string | null;
  input_prompt?: InputPromptInfo | null;
  input_tokens_total: number;
  input_tokens_consumed: number;
  input_stream_status?: 'all_consumed' | 'unused_remaining' | 'input_required' | 'empty_input' | 'invalid_format' | string | null;
  unused_input_tokens: string[];
  input_interactions: InputInteraction[];
}

export interface CodeExample {
  id: string;
  title: string;
  language: CodeLanguage;
  description: string;
  source_code: string;
  default_stdin: string;
  expected_output: string;
  precomputedTrace?: TraceResponse;
}

export interface BackendHealth {
  status: 'healthy' | 'unreachable' | 'checking';
  service?: string;
  version?: string;
}
