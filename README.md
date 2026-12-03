# Subako Example: Custom Widgets for ask_user

A [Subako](https://subako.ai) agent that helps plan trips and asks for details with forms. Besides the built-in widgets, it uses two custom widgets that the page draws itself:

- `date_range`: a check-in and a check-out date
- `place_picker`: places the agent suggests, on a map and as a list, to pick one from

The agent is defined with the [Subako Terraform Provider](https://github.com/subako-ai/terraform-provider-subako), and the page is built with [`@subako-ai/assistant-ui`](https://www.npmjs.com/package/@subako-ai/assistant-ui).

- Walkthrough (Japanese): [エージェントがフォームで聞いてくる – Subako の ask_user とカスタムウィジェット](https://zenn.dev/kikuvi/articles/subako-ask-user)

## What's inside

```
main.tf                   the agent: its prompt, its model, and ask_user with the two custom widgets
variables.tf              the agent's name, its model provider, and the page's origin
app/
  vite.config.ts          the page's backend: creates a session and mints its token with an API key
  src/main.tsx            starts a session and mounts the chat
  src/app.tsx             <SubakoChat> with a renderer for each custom widget
  src/date-range.tsx      the date_range widget
  src/place-picker.tsx    the place_picker widget
```

## Requirements

- Terraform 1.5 or later
- Node.js 22 or later
- [Subako CLI](https://github.com/subako-ai/subako-cli)

## Usage

```sh
# 1. Sign in to Subako and pick the Workspace to deploy to
subako login --org <organization handle> --server https://api.jp.cloud.subako.ai
subako workspace use <workspace name>

# 2. Deploy the agent
terraform init
terraform apply

# 3. Mint an API key for the page's backend, in the same Workspace
subako api-key mint --label custom-widgets-example \
  --permission session.create --permission session.manage --permission session.read

# 4. Run the page
cd app
cp .env.example .env    # fill in SUBAKO_API_KEY and SUBAKO_AGENT_ID (terraform output -raw agent_id)
npm install
npm run dev
```

Open <http://localhost:5173> and write, for example:

```
I'd like to stay in Kyoto for two nights next month. Which area should I stay in?
```

The agent puts one form with the dates (`date_range`) and a few areas on a map (`place_picker`), then answers with what was picked.

The API key stays in Vite's dev server, which creates the session and mints a session token for the page; the browser only holds that token. A real backend would sign the person in before doing either.

### Using the US region

`model_provider_id` defaults to the "Subako" Model Provider in the Japan region. For the US region, leave out `--server` in `subako login`, look up the provider's ID with `subako model-provider list`, and pass it:

```sh
terraform apply -var 'model_provider_id=<model provider ID>'
```

Then set `SUBAKO_BASE_URL=https://api.us.cloud.subako.ai` in `app/.env`.

### Serving the page elsewhere

The agent only answers sessions opened from the origins in `allowed_origins`, `http://localhost:5173` by default. To serve the page from another origin, add it:

```sh
terraform apply -var 'allowed_origins=["http://localhost:5173","https://example.com"]'
```

## The custom widgets

`main.tf` declares each custom widget in the agent's `ask_user` widgets: its `id`, a `description` the model reads to choose it, a `props` schema for what the agent fills in, and an `answer` schema for what the person sends back. Subako checks both.

| Widget | The agent fills in | The person answers |
| --- | --- | --- |
| `date_range` | nothing | `{ start, end }`, as YYYY-MM-DD |
| `place_picker` | `places`: each with an `id`, a `name`, a `description` and its `lat` and `lon` | `{ id }` of the place picked |

`app/src/app.tsx` registers a renderer under each id with `<SubakoChat widgets>`. A renderer gets the agent's `props` and sets the answer with `onChange`.

An app with no renderer for a widget, such as the Subako console, answers that question as unsupported, and the agent asks for it again in plain words.

The map in `place_picker` is drawn with [Leaflet](https://leafletjs.com) and tiles from [OpenStreetMap](https://www.openstreetmap.org/copyright). Follow the [tile usage policy](https://operations.osmfoundation.org/policies/tiles/), or switch to another tile provider, if you build on it.

## Cleaning up

```sh
terraform destroy
subako api-key revoke <key ID>
```

Deleting the Agent also deletes its Sessions.

## License

Licensed under either of [Apache License, Version 2.0](LICENSE-APACHE) or [MIT license](LICENSE-MIT) at your option.
