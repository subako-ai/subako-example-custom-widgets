import type { WidgetProps } from "@subako-ai/assistant-ui";
import { type ReactNode, useState } from "react";

/** The `date_range` widget: a check-in and a check-out date, answered once both are picked in order. */
export function DateRangeWidget({ onChange }: WidgetProps): ReactNode {
	const [start, setStart] = useState("");
	const [end, setEnd] = useState("");
	const today = new Date().toLocaleDateString("sv-SE"); // YYYY-MM-DD

	const update = (nextStart: string, nextEnd: string) => {
		setStart(nextStart);
		setEnd(nextEnd);
		// Both dates, in order, are an answer; anything else is none yet.
		onChange(nextStart && nextEnd && nextStart < nextEnd ? { start: nextStart, end: nextEnd } : undefined);
	};

	return (
		<div className="date-range">
			<label>
				<span>Check-in</span>
				<input type="date" min={today} value={start} onChange={(e) => update(e.target.value, end)} />
			</label>
			<label>
				<span>Check-out</span>
				<input type="date" min={start || today} value={end} onChange={(e) => update(start, e.target.value)} />
			</label>
		</div>
	);
}
