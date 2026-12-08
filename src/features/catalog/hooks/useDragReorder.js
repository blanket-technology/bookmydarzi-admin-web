import { useEffect, useRef, useState } from "react";
import api from "../../../services/api.js";
import { extractErrorMessage } from "../../../utils/formatters.js";
import { notifyError } from "../../../services/dialogService.js";

/**
 * Native HTML5 drag-and-drop reordering for a card grid,
 * with optimistic local order + a single bulk persist call.
 *
 * Touch support: HTML5 drag events (dragstart/dragover/dragend) never fire
 * on touchscreens at all, so reordering was previously non-functional on
 * any tablet/touch laptop, not just visually cramped - the grip handle's
 * onMouseDown/onMouseUp "arming" gesture has no touch equivalent either.
 * The touchstart/touchmove/touchend handlers below reuse the exact same
 * `order`/persist state as the mouse path, just driven by
 * document.elementFromPoint() under the finger instead of native DnD's
 * own hit-testing (which also doesn't exist for touch).
 */
export default function useDragReorder(items, getId, reorderPath, onPersisted) {
  const [order, setOrder] = useState(items);
  const [dragId, setDragId] = useState(null);
  const [armedId, setArmedId] = useState(null);
  const touchDragIdRef = useRef(null);

  // Syncs local optimistic order back to the upstream `items` prop whenever
  // it changes (e.g. a refetch after another admin's edit) - but never while
  // a drag is in progress, so an incoming prop update can't yank a card out
  // from under the user's cursor mid-drag.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (dragId != null) return;
    setOrder((prev) => {
      if (prev.length !== items.length) return items;
      for (let i = 0; i < items.length; i += 1) {
        if (getId(prev[i]) !== getId(items[i])) return items;
      }
      return prev;
    });
  }, [items, dragId, getId]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const persist = async (newOrder) => {
    try {
      await api.post(reorderPath, {
        items: newOrder.map((it, idx) => ({ id: getId(it), display_order: idx + 1 })),
      });
      onPersisted?.(newOrder);
    } catch (err) {
      notifyError(extractErrorMessage(err, "Failed to save new order."));
      onPersisted?.(null);
    }
  };

  const moveBefore = (activeId, overId) => {
    if (activeId == null || overId === activeId) return;
    setOrder((prev) => {
      const from = prev.findIndex((x) => getId(x) === activeId);
      const to = prev.findIndex((x) => getId(x) === overId);
      if (from === -1 || to === -1) return prev;
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  };

  const finishDrag = () => {
    const dropped = order;
    setDragId(null);
    setArmedId(null);
    touchDragIdRef.current = null;
    const changed = dropped.some((it, i) => getId(it) !== getId(items[i]));
    if (changed) persist(dropped);
  };

  const cardProps = (item) => ({
    draggable: armedId === getId(item),
    onDragStart: (e) => { setDragId(getId(item)); e.dataTransfer.effectAllowed = "move"; },
    onDragOver: (e) => {
      e.preventDefault();
      if (dragId == null) return;
      moveBefore(dragId, getId(item));
    },
    onDragEnd: finishDrag,
    // data-drag-id lets the touchmove handler below find which card is
    // under the finger via document.elementFromPoint(), since touch events
    // (unlike mouse dragover) don't fire on the element being touched over.
    "data-drag-id": String(getId(item)),
  });

  const handleProps = (item) => ({
    onMouseDown: () => setArmedId(getId(item)),
    onMouseUp: () => setArmedId(null),
    onClick: (e) => e.stopPropagation(),
    onTouchStart: () => {
      const id = getId(item);
      setArmedId(id);
      setDragId(id);
      touchDragIdRef.current = id;
    },
    onTouchMove: (e) => {
      if (touchDragIdRef.current == null) return;
      // preventDefault stops the page from scrolling while reordering -
      // must be called on every move, not just the first, since passive
      // touch listeners otherwise still let the browser take over.
      e.preventDefault();
      const touch = e.touches[0];
      if (!touch) return;
      const el = document.elementFromPoint(touch.clientX, touch.clientY)?.closest("[data-drag-id]");
      if (!el) return;
      const overId = el.dataset.dragId;
      // getId(item) may be a number; data-drag-id is always a string, so
      // compare against the order array's own stringified ids to avoid a
      // type-mismatch false-negative on every single move.
      const match = order.find((x) => String(getId(x)) === overId);
      if (match) moveBefore(touchDragIdRef.current, getId(match));
    },
    onTouchEnd: finishDrag,
    title: "Drag to reorder",
    className: "cursor-grab active:cursor-grabbing text-gray-300 hover:text-gray-500 shrink-0 touch-none",
  });

  return { order, cardProps, handleProps, isDragging: dragId != null };
}
