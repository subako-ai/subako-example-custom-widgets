import type { WidgetProps } from "@subako-ai/assistant-ui";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { type ReactNode, useEffect, useRef, useState } from "react";

/** One place the agent offers, as main.tf's `props` schema says. */
interface Place {
	readonly id: string;
	readonly name: string;
	readonly description?: string;
	readonly lat: number;
	readonly lon: number;
}

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
	typeof value === "object" && value !== null;

/** Subako checked the props against the schema before the form reached the page, so this only narrows the type. */
const readPlaces = (props: unknown): readonly Place[] =>
	isRecord(props) && Array.isArray(props["places"]) ? (props["places"] as Place[]) : [];

const readAnswer = (value: unknown): string | undefined =>
	isRecord(value) && typeof value["id"] === "string" ? value["id"] : undefined;

/** A numbered pin, filled in when it is the one picked. */
const pin = (index: number, picked: boolean): L.DivIcon =>
	L.divIcon({
		className: "",
		html: `<div class="place-pin${picked ? " picked" : ""}">${index + 1}</div>`,
		iconSize: [28, 28],
		iconAnchor: [14, 14],
	});

/** The `place_picker` widget: the agent's candidates on a map and in a list; picking either answers with its id. */
export function PlacePickerWidget({ props, value, onChange }: WidgetProps): ReactNode {
	const places = readPlaces(props);
	const [picked, setPicked] = useState(() => readAnswer(value));
	const element = useRef<HTMLDivElement>(null);
	const markers = useRef(new Map<string, L.Marker>());

	const pick = (id: string): void => {
		setPicked(id);
		onChange({ id });
	};
	// The map's click handlers are bound once; they reach the latest `pick` through this.
	const pickRef = useRef(pick);
	pickRef.current = pick;

	const key = JSON.stringify(places);
	useEffect(() => {
		if (element.current === null || places.length === 0) {
			return undefined;
		}
		const map = L.map(element.current, { scrollWheelZoom: false });
		L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
			maxZoom: 19,
			attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
		}).addTo(map);
		places.forEach((place, index) => {
			const marker = L.marker([place.lat, place.lon], { icon: pin(index, false), title: place.name })
				.addTo(map)
				.on("click", () => pickRef.current(place.id));
			markers.current.set(place.id, marker);
		});
		map.fitBounds(L.latLngBounds(places.map((place) => [place.lat, place.lon])), { padding: [40, 40], maxZoom: 15 });
		return () => {
			map.remove();
			markers.current.clear();
		};
	}, [key]);

	useEffect(() => {
		places.forEach((place, index) => {
			const marker = markers.current.get(place.id);
			marker?.setIcon(pin(index, place.id === picked));
			marker?.setZIndexOffset(place.id === picked ? 1000 : 0);
		});
	}, [picked, key]);

	if (places.length === 0) {
		return <div className="subako-input-hint">The agent sent no places to pick from.</div>;
	}
	return (
		<div className="place-picker">
			<div ref={element} className="place-map" />
			<ol className="place-list">
				{places.map((place, index) => (
					<li key={place.id}>
						<button type="button" aria-pressed={place.id === picked} onClick={() => pick(place.id)}>
							<span className="place-number">{index + 1}</span>
							<span>
								<strong>{place.name}</strong>
								{place.description === undefined ? null : <span className="place-description">{place.description}</span>}
							</span>
						</button>
					</li>
				))}
			</ol>
		</div>
	);
}
