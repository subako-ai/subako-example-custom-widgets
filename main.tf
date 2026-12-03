terraform {
  required_version = ">= 1.5"

  required_providers {
    subako = {
      source  = "subako-ai/subako"
      version = "~> 0.2.11"
    }
  }
}

# Uses the Subako CLI's credential and the workspace `subako workspace use`
# selected. Set SUBAKO_WORKSPACE to pin another one, and SUBAKO_TOKEN to use an
# API key instead.
provider "subako" {}

locals {
  iso_date = { type = "string", pattern = "^\\d{4}-\\d{2}-\\d{2}$" }
}

resource "subako_agent" "trip_planner" {
  name              = var.agent_name
  model_provider_id = var.model_provider_id

  system_prompt = <<-EOT
    You help people plan trips. Answer in the language the person writes in.
    Ask what you need in one form. You do not know today's date, so never work out dates or name
    a month or year yourself: ask for the dates with the date_range widget, whose calendar knows
    the date. When the person has several places to choose from, such as areas to stay in or spots
    to visit, offer three to six of them with the place_picker widget instead of listing them in
    text. If the page cannot show a widget, ask for that again in plain words.
  EOT

  model = {
    openai_responses = {
      name             = "sparrow"
      max_tokens       = 16000
      context_window   = 400000
      reasoning_effort = "low"
    }
  }

  builtin = {
    ask_user = {
      widgets = [
        { select = {} },
        { text = {} },
        { confirm = {} },
        # The page registers a renderer under each custom widget's id (app/src/app.tsx).
        # A change to props or answer that would break it takes a new id.
        {
          custom = {
            id          = "date_range"
            description = "A calendar to pick the dates of a stay. Answered with the check-in and check-out dates, as YYYY-MM-DD."
            # What the agent fills in: nothing, the calendar is the same every time.
            props = jsonencode({ type = "object", properties = {}, additionalProperties = false })
            # What the person sends back.
            answer = jsonencode({
              type                 = "object"
              properties           = { start = local.iso_date, end = local.iso_date }
              required             = ["start", "end"]
              additionalProperties = false
            })
          }
        },
        {
          custom = {
            id          = "place_picker"
            description = "A map with places to choose from, such as areas to stay in or spots to visit. Fill in three to six real places, each with its coordinates and a one-line description; no entry for \"none of these\", since the person can skip the question. Answered with the id of the place picked."
            props = jsonencode({
              type = "object"
              properties = {
                places = {
                  type     = "array"
                  minItems = 1
                  maxItems = 8
                  items = {
                    type = "object"
                    properties = {
                      id          = { type = "string", description = "A short id, unique among the places." }
                      name        = { type = "string" }
                      description = { type = "string", description = "One line on why the person might pick it." }
                      lat         = { type = "number", minimum = -90, maximum = 90 }
                      lon         = { type = "number", minimum = -180, maximum = 180 }
                    }
                    required             = ["id", "name", "lat", "lon"]
                    additionalProperties = false
                  }
                }
              }
              required             = ["places"]
              additionalProperties = false
            })
            answer = jsonencode({
              type                 = "object"
              properties           = { id = { type = "string" } }
              required             = ["id"]
              additionalProperties = false
            })
          }
        },
      ]
    }
  }

  # The page opens its session from the browser, so the agent has to allow its origin.
  allowed_origins = var.allowed_origins
}
