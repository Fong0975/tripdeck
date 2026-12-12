import type { EditItem, EditSpec } from '@/components/Checklist/shared/types';
import type {
  Attraction,
  DayPlan,
  TravelConnection,
  TripContent,
} from '@/types';

/**
 * Stub components for `vi.mock` factories. Each renders one plain button per
 * callback prop (labelled `<action>-<id>`) that invokes it with fixed
 * arguments, so a parent's wiring can be tested without the real child.
 *
 * Usage:
 * ```ts
 * vi.mock('./X', async () => ({
 *   default: (await import('@/test-utils/stubs')).XStub,
 * }));
 * ```
 */

/** Callbacks shared by `PlannerLayout` and `DayPlanner`. */
export interface DayCallbacks {
  onEditDayNote: (dayIndex: number) => void;
  onOpenDayMap: (dayIndex: number) => void;
  onAddAttraction: (dayIndex: number | null) => void;
  onEditAttraction: (dayIndex: number | null, attraction: Attraction) => void;
  onDeleteAttraction: (dayIndex: number | null, attractionId: number) => void;
  onDuplicateAttraction: (
    dayIndex: number | null,
    attraction: Attraction,
  ) => void;
  onEditConnection: (dayIndex: number, connection: TravelConnection) => void;
  onDeleteConnection: (dayIndex: number, connectionId: number) => void;
  onAddConnection: (dayIndex: number, fromId: number, toId: number) => void;
  onAddLocation: (dayIndex: number, name: string) => void;
  onUpdateLocation: (
    dayIndex: number,
    locationId: number,
    name: string,
  ) => void;
  onDeleteLocation: (dayIndex: number, locationId: number) => void;
}

/**
 * Stub for one day of the planner. Attraction triggers act on the day's
 * first attraction; connection triggers render only when the day has one.
 */
function DayStub({
  day,
  dayIndex,
  onEditDayNote,
  onOpenDayMap,
  onAddAttraction,
  onEditAttraction,
  onDeleteAttraction,
  onDuplicateAttraction,
  onEditConnection,
  onDeleteConnection,
  onAddConnection,
  onAddLocation,
  onUpdateLocation,
  onDeleteLocation,
}: DayCallbacks & { day: DayPlan; dayIndex: number }) {
  return (
    <div>
      <span>day-column-{dayIndex}</span>
      <button onClick={() => onEditDayNote(dayIndex)}>
        edit-day-note-{dayIndex}
      </button>
      <button onClick={() => onOpenDayMap(dayIndex)}>
        open-day-map-{dayIndex}
      </button>
      <button onClick={() => onAddAttraction(dayIndex)}>
        add-attraction-{dayIndex}
      </button>
      <button onClick={() => onEditAttraction(dayIndex, day.attractions[0])}>
        edit-attraction-{dayIndex}
      </button>
      <button
        onClick={() => onDeleteAttraction(dayIndex, day.attractions[0].id)}
      >
        delete-attraction-{dayIndex}
      </button>
      <button
        onClick={() => onDuplicateAttraction(dayIndex, day.attractions[0])}
      >
        duplicate-attraction-{dayIndex}
      </button>
      {day.connections[0] && (
        <button onClick={() => onEditConnection(dayIndex, day.connections[0])}>
          edit-connection-{dayIndex}
        </button>
      )}
      {day.connections[0] && (
        <button
          onClick={() => onDeleteConnection(dayIndex, day.connections[0].id)}
        >
          delete-connection-{dayIndex}
        </button>
      )}
      <button onClick={() => onAddConnection(dayIndex, 10, 11)}>
        add-connection-{dayIndex}
      </button>
      <button onClick={() => onAddLocation(dayIndex, 'New Location')}>
        add-location-{dayIndex}
      </button>
      <button
        onClick={() => onUpdateLocation(dayIndex, 50, 'Updated Location')}
      >
        update-location-{dayIndex}
      </button>
      <button onClick={() => onDeleteLocation(dayIndex, 50)}>
        delete-location-{dayIndex}
      </button>
    </div>
  );
}

/**
 * Stub for `PlannerLayout`: a flat list of {@link DayStub}s, one per day,
 * plus triggers for the unscheduled list (acting on its first attraction),
 * without any drag-and-drop context. Shows the selected day index.
 */
export function PlannerLayoutStub({
  content,
  selectedDayIndex,
  onSelectDay,
  ...callbacks
}: DayCallbacks & {
  content: TripContent;
  selectedDayIndex: number;
  onSelectDay: (dayIndex: number) => void;
}) {
  const [firstUnscheduled] = content.unscheduledAttractions;
  return (
    <div>
      <span>selected-day-{selectedDayIndex}</span>
      {content.days.map((day, dayIndex) => (
        <button key={day.id} onClick={() => onSelectDay(dayIndex)}>
          select-day-{dayIndex}
        </button>
      ))}
      <button onClick={() => callbacks.onAddAttraction(null)}>
        add-unscheduled-attraction
      </button>
      {firstUnscheduled && (
        <>
          <button
            onClick={() => callbacks.onEditAttraction(null, firstUnscheduled)}
          >
            edit-unscheduled-attraction
          </button>
          <button
            onClick={() =>
              callbacks.onDeleteAttraction(null, firstUnscheduled.id)
            }
          >
            delete-unscheduled-attraction
          </button>
          <button
            onClick={() =>
              callbacks.onDuplicateAttraction(null, firstUnscheduled)
            }
          >
            duplicate-unscheduled-attraction
          </button>
        </>
      )}
      {content.days.map((day, dayIndex) => (
        <DayStub key={day.id} day={day} dayIndex={dayIndex} {...callbacks} />
      ))}
    </div>
  );
}

/**
 * Stub for the checklist `EditableItemRow`. Spec triggers act on spec id 100.
 */
export function EditableItemRowStub({
  item,
  onUpdateItem,
  onDeleteItem,
  onAddSpec,
  onUpdateSpec,
  onDeleteSpec,
  onMoveItem,
  moveDisabled,
}: {
  item: EditItem;
  onMoveItem?: (item: EditItem) => void;
  moveDisabled?: boolean;
  onUpdateItem: (itemId: number, fields: Partial<EditItem>) => void;
  onDeleteItem: (itemId: number) => void;
  onAddSpec: (itemId: number) => void;
  onUpdateSpec: (
    itemId: number,
    specId: number,
    fields: Partial<EditSpec>,
  ) => void;
  onDeleteSpec: (itemId: number, specId: number) => void;
}) {
  return (
    <div>
      <span>{item.name}</span>
      <button onClick={() => onUpdateItem(item.id, { name: 'Updated' })}>
        update-item-{item.id}
      </button>
      <button onClick={() => onDeleteItem(item.id)}>
        delete-item-{item.id}
      </button>
      <button onClick={() => onAddSpec(item.id)}>add-spec-{item.id}</button>
      {onMoveItem && (
        <button disabled={moveDisabled} onClick={() => onMoveItem(item)}>
          move-item-{item.id}
        </button>
      )}
      <button
        onClick={() => onUpdateSpec(item.id, 100, { name: 'Updated Spec' })}
      >
        update-spec-{item.id}
      </button>
      <button onClick={() => onDeleteSpec(item.id, 100)}>
        delete-spec-{item.id}
      </button>
    </div>
  );
}

/**
 * Stub for `MarkdownField`: a plain labelled textarea with no edit/preview
 * tabs, so the Markdown renderer is never loaded.
 */
export function MarkdownFieldStub({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <textarea
      aria-label={label}
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
    />
  );
}

/**
 * Stub for `ClampedTextSection`: renders the optional label, the raw content
 * (exposing the `markdown` flag as `data-markdown`), and the same top and
 * optional bottom dividers as the real component.
 */
export function ClampedTextSectionStub({
  content,
  label,
  showBottomDivider,
  markdown = true,
}: {
  content: string;
  label?: string;
  showBottomDivider: boolean;
  markdown?: boolean;
}) {
  return (
    <div>
      <hr />
      {label && <p>{label}</p>}
      <div data-markdown={String(markdown)}>{content}</div>
      {showBottomDivider && <hr />}
    </div>
  );
}
