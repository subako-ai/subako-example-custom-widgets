variable "agent_name" {
  description = "The agent's name in the workspace."
  type        = string
  default     = "Trip Planner"
}

variable "model_provider_id" {
  description = "The model provider the agent runs on. The default is the \"Subako\" provider in the Japan region."
  type        = string
  default     = "01a17bc6-1f73-7460-92fd-dc9b270f1e4e"
}

variable "allowed_origins" {
  description = "Browser origins the agent's sessions answer: where the page is served."
  type        = set(string)
  default     = ["http://localhost:5173"]
}
