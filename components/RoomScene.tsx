"use client";
import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import Image from "next/image";
import { formatNumber } from "@/lib/date";
import { buildRoom } from "./roomGeometry";
import { cameraFrame, renderer, startCamera } from "./roomCamera";
import css from "./Orbit.module.css";

type Props = {
  kind: string;
  capacity: number;
  guests?: number;
  compact?: boolean;
  selection?: {
    chosen: number[];
    occupied: number[];
    toggle: (id: number) => void;
  };
};
const photos: Record<string, number[]> = {
  hall: [8263, 8266],
  office: [8182, 8232],
  meeting: [8220, 8227],
  conference: [8279, 8284],
};
const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));
type Point = { x: number; y: number };
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export default function RoomScene(props: Props) {
  return <Viewer key={props.kind} {...props} />;
}
function Viewer({ kind, capacity, guests = 0, compact, selection }: Props) {
  const room = useMemo(
    () => buildRoom(kind, capacity, guests),
    [kind, capacity, guests],
  );
  const [cam, setCam] = useState(() => startCamera(!!selection));
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    if (!expanded) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExpanded(false);
    };
    document.addEventListener("keydown", escape);
    return () => {
      document.body.style.overflow = before;
      document.removeEventListener("keydown", escape);
    };
  }, [expanded]);
  const [photo, setPhoto] = useState(-1);
  const [failed, setFailed] = useState(false);
  const [spin, setSpin] = useState(false);
  const [pan, setPan] = useState(false);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const canvas = useRef<HTMLCanvasElement>(null),
    stage = useRef<HTMLDivElement>(null);
  const gpu = useRef<ReturnType<typeof renderer>>(null);
  const pointers = useRef(new Map<number, Point>());
  const moved = useRef(false),
    origin = useRef({ x: 0, y: 0 });
  // Portrait fullscreen fits the long side of the hall along the phone.
  const portrait =
    expanded && size.height > size.width * 1.35 && kind === "hall";
  const frame = useMemo(
    () =>
      cameraFrame(
        portrait ? { ...cam, angle: cam.angle + Math.PI / 2 } : cam,
        room,
        size.width,
        size.height,
      ),
    [cam, room, size, portrait],
  );
  const gallery = photos[kind] ?? photos.hall;
  const showPhoto = photo >= 0 || failed;
  useEffect(() => {
    const node = canvas.current!,
      wrapper = stage.current!;
    const setup = () => {
      gpu.current = renderer(node);
      setFailed(!gpu.current);
      setSize({ width: wrapper.clientWidth, height: wrapper.clientHeight });
    };
    const lost = (e: Event) => {
      e.preventDefault();
      gpu.current = null;
      setFailed(true);
    };
    setup();
    const ro = new ResizeObserver(() =>
      setSize({ width: wrapper.clientWidth, height: wrapper.clientHeight }),
    );
    ro.observe(wrapper);
    node.addEventListener("webglcontextlost", lost);
    node.addEventListener("webglcontextrestored", setup);
    return () => {
      ro.disconnect();
      gpu.current?.dispose();
      node.removeEventListener("webglcontextlost", lost);
      node.removeEventListener("webglcontextrestored", setup);
    };
  }, []);
  useEffect(() => {
    if (!showPhoto && frame.width && frame.height)
      gpu.current?.draw(room.data, frame);
  }, [frame, room, showPhoto]);
  useEffect(() => {
    if (!spin || showPhoto) return;
    let id = 0,
      last = performance.now();
    function animate(now: number) {
      const delta = Math.min(60, now - last);
      last = now;
      setCam((c) => ({ ...c, angle: c.angle + delta * 0.00031 }));
      id = requestAnimationFrame(animate);
    }
    id = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(id);
  }, [spin, showPhoto]);
  function zoom(factor: number) {
    setCam((c) => ({ ...c, zoom: clamp(c.zoom * factor, 0.7, 3.8) }));
  }
  useEffect(() => {
    const element = stage.current!;
    const wheel = (e: WheelEvent) => {
      if (compact || showPhoto || e.ctrlKey) return;
      e.preventDefault();
      zoom(Math.exp(-clamp(e.deltaY, -150, 150) * 0.002));
    };
    element.addEventListener("wheel", wheel, { passive: false });
    return () => element.removeEventListener("wheel", wheel);
  }, [showPhoto, compact]);
  function move(dx: number, dy: number, ratio: number, translate: boolean) {
    setCam((c) => ({
      ...c,
      zoom: clamp(c.zoom * ratio, 0.7, 3.8),
      ...(translate
        ? {
            x: clamp(c.x + dx / size.width, -1.7, 1.7),
            y: clamp(c.y + dy / size.height, -1.7, 1.7),
          }
        : {
            angle: c.angle - dx * 0.009,
            tilt: clamp(c.tilt + dy * 0.007, 0.16, Math.PI / 2),
          }),
    }));
  }
  function down(e: PointerEvent<HTMLDivElement>) {
    if (compact || showPhoto) return;
    setSpin(false);
    const p = { x: e.clientX, y: e.clientY };
    if (!pointers.current.size) {
      origin.current = p;
      moved.current = false;
    } else moved.current = true;
    pointers.current.set(e.pointerId, p);
    (e.target as Element).setPointerCapture(e.pointerId);
  }
  function drag(e: PointerEvent<HTMLDivElement>) {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const p = { x: e.clientX, y: e.clientY };
    if (!moved.current && distance(p, origin.current) < 5) return;
    moved.current = true;
    const other = [...pointers.current.entries()].find(
      ([id]) => id !== e.pointerId,
    )?.[1];
    const factor = other
      ? distance(p, other) / Math.max(1, distance(prev, other))
      : 1;
    move(
      (p.x - prev.x) / (other ? 2 : 1),
      (p.y - prev.y) / (other ? 2 : 1),
      factor,
      !!other || pan || e.shiftKey || e.buttons === 2,
    );
    pointers.current.set(e.pointerId, p);
  }
  function reset(top = false) {
    setSpin(false);
    setPan(false);
    const start = startCamera(!!selection);
    setCam(top ? { ...start, tilt: Math.PI / 2, angle: 0 } : start);
  }
  function action(
    label: string,
    icon: string,
    run: () => void,
    pressed?: boolean,
  ) {
    return (
      <button
        type="button"
        aria-label={label}
        title={label}
        aria-pressed={pressed}
        onClick={run}
      >
        {icon}
      </button>
    );
  }
  const marker = clamp(frame.scale * 0.88 * Math.sin(cam.tilt), 15, 43);
  return (
    <div
      className={css.viewer}
      data-expanded={expanded || undefined}
      data-compact={compact || undefined}
    >
      {!compact && (
        <div className={css.menu}>
          <div className={css.segment}>
            {!failed && (
              <button
                type="button"
                aria-pressed={!showPhoto}
                onClick={() => setPhoto(-1)}
              >
                مدل <bdi dir="ltr">۳۶۰°</bdi>
              </button>
            )}
            <button
              type="button"
              aria-pressed={showPhoto}
              onClick={() => {
                setPhoto(0);
                setSpin(false);
              }}
            >
              عکس واقعی
            </button>
          </div>
          <div className={css.tools}>
            {!showPhoto && (
              <>
                {action(
                  "چرخش خودکار",
                  spin ? "Ⅱ" : "⟳",
                  () => setSpin(!spin),
                  spin,
                )}
                {action(
                  "جابه‌جایی",
                  "✥",
                  () => {
                    setPan(!pan);
                    setSpin(false);
                  },
                  pan,
                )}
                {action("نمای بالا", "▦", () => reset(true))}
                {action("بازنشانی نما", "⌂", () => reset())}
              </>
            )}
            {action(
              expanded ? "خروج از تمام‌صفحه" : "تمام‌صفحه",
              expanded ? "×" : "⛶",
              () => setExpanded(!expanded),
              expanded,
            )}
          </div>
        </div>
      )}
      <div
        className={css.stage}
        data-interactive={!compact && !showPhoto}
        ref={stage}
        tabIndex={compact || showPhoto ? undefined : 0}
        role="group"
        aria-label="مدل شماتیک فضا، برای چرخش از کلیدهای جهت استفاده کن"
        onContextMenu={(e) => {
          if (!compact) e.preventDefault();
        }}
        onPointerDown={down}
        onPointerMove={drag}
        onPointerUp={(e) => pointers.current.delete(e.pointerId)}
        onPointerCancel={(e) => pointers.current.delete(e.pointerId)}
        onLostPointerCapture={(e) => pointers.current.delete(e.pointerId)}
        onKeyDown={(e) => {
          if (compact || showPhoto || e.target !== e.currentTarget) return;
          const directions: Record<string, [number, number]> = {
            ArrowLeft: [-24, 0],
            ArrowRight: [24, 0],
            ArrowDown: [0, 24],
            ArrowUp: [0, -24],
          };
          const dir = directions[e.key];
          if (dir) {
            e.preventDefault();
            setSpin(false);
            move(dir[0], dir[1], 1, pan || e.shiftKey);
          }
          if (e.key === "+" || e.key === "=") zoom(1.2);
          if (e.key === "-") zoom(1 / 1.2);
          if (e.key === "Home") reset();
        }}
      >
        <canvas ref={canvas} hidden={showPhoto} aria-hidden="true" />
        {showPhoto ? (
          <Image
            className={css.photo}
            src={`/images/teckon/${gallery[Math.max(photo, 0)]}.jpg`}
            fill
            sizes="(max-width:820px) 100vw, 760px"
            alt="نمای واقعی فضای تکآن"
            draggable={false}
          />
        ) : (
          selection &&
          size.width > 0 &&
          room.seats.map((seat) => {
            const occupied = selection.occupied.includes(seat.id),
              active = selection.chosen.includes(seat.id);
            const pos = frame.project(seat);
            return (
              <button
                type="button"
                key={seat.id}
                className={css.pin}
                style={{
                  ...pos,
                  width: marker,
                  height: marker,
                  fontSize: clamp(marker * 0.48, 9, 15),
                }}
                aria-label={
                  "صندلی " +
                  formatNumber(seat.id) +
                  (occupied ? "، رزروشده" : "")
                }
                aria-pressed={active}
                aria-disabled={occupied}
                tabIndex={
                  occupied ||
                  pos.left < 0 ||
                  pos.top < 0 ||
                  pos.left > size.width ||
                  pos.top > size.height
                    ? -1
                    : 0
                }
                onClick={(e) => {
                  if (!occupied && (!e.detail || !moved.current))
                    selection.toggle(seat.id);
                }}
              >
                {formatNumber(seat.id)}
              </button>
            );
          })
        )}
      </div>
      {!compact && (
        <div className={css.bottom}>
          {showPhoto ? (
            <>
              {action("عکس قبلی", "→", () =>
                setPhoto(
                  (Math.max(photo, 0) + gallery.length - 1) % gallery.length,
                ),
              )}
              <span>
                عکس {formatNumber(Math.max(0, photo) + 1)} از{" "}
                {formatNumber(gallery.length)}
              </span>
              {action("عکس بعدی", "←", () =>
                setPhoto((Math.max(0, photo) + 1) % gallery.length),
              )}
            </>
          ) : (
            <>
              {action("کوچک‌نمایی", "−", () => zoom(1 / 1.25))}
              <span>
                {pan
                  ? "برای جابه‌جایی بکش"
                  : spin
                    ? "چرخش خودکار"
                    : failed
                      ? ""
                      : "برای چرخش بکش · با دو انگشت زوم کن"}
              </span>
              {action("بزرگ‌نمایی", "+", () => zoom(1.25))}
            </>
          )}
        </div>
      )}
    </div>
  );
}
