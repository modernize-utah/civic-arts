"use client";

import { useState } from "react";
import { hintClass, labelClass, inputClass, cellSubClass, plainListClass, orderListClass, orderRowClass, dragHandleClass, orderNumberClass, orderNameClass, orderButtonsClass } from "@mc/portal-core/ui-classes";
import { buttonVariants } from "@mc/ui";

type Item = { id: string; name: string; every_year: boolean };

// Chooses a group's items and their order. Three ways to reorder, all with the same result:
// type a number, drag a row, or use Move up and Move down (keyboard). Nothing is saved until Save.
export function GroupItemsEditor({ groupName, items, initial }: { groupName: string; items: Item[]; initial: string[] }) {
  const byId = new Map(items.map((i) => [i.id, i]));
  const [order, setOrder] = useState<string[]>(initial.filter((id) => byId.has(id)));
  const [dragging, setDragging] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const left = items.filter((i) => !order.includes(i.id));

  const moveTo = (id: string, index: number) => {
    setOrder((cur) => {
      const rest = cur.filter((x) => x !== id);
      const at = Math.max(0, Math.min(index, rest.length));
      return [...rest.slice(0, at), id, ...rest.slice(at)];
    });
    setSaid(`${byId.get(id)?.name} moved to number ${Math.max(1, Math.min(index + 1, order.length))}.`);
  };

  return (
    <div>
      <p className="sr-only" aria-live="polite">
        {said}
      </p>
      <ol className={orderListClass} aria-label={`Items in ${groupName}, in order`}>
        {order.map((id, index) => {
          const item = byId.get(id)!;
          return (
            <li
              key={id}
              className={orderRowClass}
              data-dragging={dragging === id || undefined}
              draggable
              onDragStart={(e) => {
                setDragging(id);
                e.dataTransfer.effectAllowed = "move";
              }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (dragging && dragging !== id) moveTo(dragging, index);
                setDragging(null);
              }}
              onDragEnd={() => setDragging(null)}
            >
              <input type="hidden" name="item" value={id} />
              <span className={dragHandleClass} aria-hidden="true" title="Drag to reorder">
                ⋮⋮
              </span>
              <label className="sr-only" htmlFor={`pos-${groupName}-${id}`}>
                Order number for {item.name}
              </label>
              <input
                id={`pos-${groupName}-${id}`}
                className={inputClass + " " + orderNumberClass}
                type="number"
                min={1}
                max={order.length}
                key={`${id}-${index}`}
                defaultValue={index + 1}
                onBlur={(e) => {
                  const n = Number(e.currentTarget.value);
                  if (Number.isInteger(n) && n >= 1 && n - 1 !== index) moveTo(id, n - 1);
                  else e.currentTarget.value = String(index + 1);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    e.currentTarget.blur();
                  }
                }}
              />
              <span className={orderNameClass}>
                {item.name}
                {item.every_year && <span className={cellSubClass}> Every year</span>}
              </span>
              <span className={orderButtonsClass}>
                <button type="button" className={buttonVariants({ variant: "outline", size: "sm" })} disabled={index === 0} onClick={() => moveTo(id, index - 1)}>
                  Move up<span className="sr-only">: {item.name}</span>
                </button>
                <button
                  type="button"
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                  disabled={index === order.length - 1}
                  onClick={() => moveTo(id, index + 1)}
                >
                  Move down<span className="sr-only">: {item.name}</span>
                </button>
                <button
                  type="button"
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                  onClick={() => {
                    setOrder((cur) => cur.filter((x) => x !== id));
                    setSaid(`${item.name} taken out of the group.`);
                  }}
                >
                  Take out<span className="sr-only">: {item.name}</span>
                </button>
              </span>
            </li>
          );
        })}
        {order.length === 0 && <li data-ui="hint" className={hintClass}>No items yet. Add some below.</li>}
      </ol>
      {left.length > 0 && (
        <div>
          <p data-ui="label" className={labelClass}>Not in this group</p>
          <ul className={plainListClass}>
            {left.map((i) => (
              <li key={i.id}>
                <button
                  type="button"
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                  onClick={() => {
                    setOrder((cur) => [...cur, i.id]);
                    setSaid(`${i.name} added at number ${order.length + 1}.`);
                  }}
                >
                  Add<span className="sr-only">: {i.name}</span>
                </button>{" "}
                {i.name}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
