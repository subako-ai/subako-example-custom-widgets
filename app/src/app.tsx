import { SubakoChat } from "@subako-ai/assistant-ui";
import { useSession } from "@subako-ai/react";
import type { ReactNode } from "react";
import { DateRangeWidget } from "./date-range";
import { PlacePickerWidget } from "./place-picker";

/** Renderers for the agent's custom widgets, by the id main.tf declares. The chat draws the built-in ones. */
const WIDGETS = { date_range: DateRangeWidget, place_picker: PlacePickerWidget };

export function App({ sessionId }: { readonly sessionId: string }): ReactNode {
	const session = useSession(sessionId, { deltas: true });
	return (
		<main className="page">
			<h1 className="title">Subako Custom Widgets</h1>
			<SubakoChat session={session} widgets={WIDGETS} className="thread" />
		</main>
	);
}
