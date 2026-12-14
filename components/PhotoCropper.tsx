import { useRef, useState, useEffect, type PointerEvent } from "react";
import { useGame } from "@/lib/game/store";
import { speak } from "@/lib/audio/speech";
import { celebrate } from "./fx/confetti";
import styles from "./Family.module.css";

type Point = { x: number; y: number };
function distance(points: Map<number, Point>) {
  const [a, b] = Array.from(points.values());
  return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
}
export function PhotoCropper() {
  const { save, photoUrl, photoError, changePhoto, actions } = useGame();
  const [source, setSource] = useState<HTMLCanvasElement>();
  const [view, move] = useState({ x: 0, y: 0, zoom: 1 });
  const [message, notice] = useState("");
  const [busy, lock] = useState(false);
  const frame = useRef<HTMLCanvasElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const points = useRef(new Map<number, Point>());
  async function choose(file: File) {
    lock(true);
    notice("");
    try {
      const image = await createImageBitmap(file, {
        imageOrientation: "from-image",
      });
      try {
        const copy = document.createElement("canvas"),
          ratio = Math.min(1, 1600 / Math.max(image.width, image.height));
        copy.width = Math.max(1, Math.round(image.width * ratio));
        copy.height = Math.max(1, Math.round(image.height * ratio));
        copy.getContext("2d")!.drawImage(image, 0, 0, copy.width, copy.height);
        points.current.clear();
        move({ x: 0, y: 0, zoom: 1 });
        setSource(copy);
      } finally {
        image.close();
      }
    } catch {
      notice("这张照片暂时打不开，请试试 JPG 或 PNG。");
    } finally {
      lock(false);
    }
  }
  const scale = source ? 512 / Math.min(source.width, source.height) : 1;
  function adjust(zoom: number, x = view.x, y = view.y) {
    if (!source) return;
    zoom = Math.max(1, Math.min(4, zoom));
    const limit = (value: number, size: number) => {
      const edge = Math.max(0, (size * scale * zoom - 512) / 2);
      return Math.min(edge, Math.max(-edge, value));
    };
    move({ x: limit(x, source.width), y: limit(y, source.height), zoom });
  }
  function drag(e: PointerEvent<HTMLCanvasElement>) {
    const active = points.current,
      old = active.get(e.pointerId);
    if (!old) return;
    const before = distance(active);
    active.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const factor = 512 / e.currentTarget.clientWidth;
    if (before) adjust((view.zoom * distance(active)) / before);
    else
      adjust(
        view.zoom,
        view.x + (e.clientX - old.x) * factor,
        view.y + (e.clientY - old.y) * factor,
      );
  }
  useEffect(() => {
    if (!source || !frame.current) return;
    const ctx = frame.current.getContext("2d")!,
      w = source.width * scale * view.zoom,
      h = source.height * scale * view.zoom;
    ctx.clearRect(0, 0, 512, 512);
    ctx.save();
    ctx.beginPath();
    ctx.arc(256, 256, 256, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(source, 256 - w / 2 + view.x, 256 - h / 2 + view.y, w, h);
    ctx.restore();
  }, [source, view, scale]);
  async function apply(reset = false) {
    lock(true);
    try {
      const blob = reset
        ? null
        : await new Promise<Blob>((resolve, reject) =>
            frame.current!.toBlob(
              (b) => (b ? resolve(b) : reject()),
              "image/png",
            ),
          );
      await changePhoto(blob);
      setSource(undefined);
      if (reset) {
        actions.updateProfile({ buddyName: "Mimi" });
        notice("米米回来啦！");
      } else {
        celebrate("win");
        const text =
          "Hi! I'm " +
          (save.profile.buddyName || "Mimi") +
          "! Let's protect our home!";
        notice(text);
        speak([{ text, lang: "en" }]);
      }
    } catch {
      notice("照片暂时无法保存，请检查浏览器存储设置。");
    } finally {
      lock(false);
    }
  }
  return (
    <fieldset disabled={busy} className={styles.crop}>
      <legend>照片只保存在这台设备上</legend>
      <input
        hidden
        ref={input}
        type="file"
        accept="image/*"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) choose(file);
        }}
      />
      {source ? (
        <>
          <canvas
            aria-label="拖动照片或双指缩放"
            ref={frame}
            width={512}
            height={512}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              points.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
            }}
            onPointerMove={drag}
            onLostPointerCapture={(e) => points.current.delete(e.pointerId)}
          />
          <label>
            拖动取景 · 缩放
            <input
              type="range"
              min="1"
              max="4"
              step=".01"
              value={view.zoom}
              onChange={(e) => adjust(+e.target.value)}
            />
          </label>
          <button onClick={() => input.current?.click()}>重新选择</button>
          <button onClick={() => apply()}>就用它！</button>
          <button onClick={() => setSource(undefined)}>取消</button>
        </>
      ) : (
        <>
          {photoUrl && <img key={photoUrl} src={photoUrl} alt="我的伙伴" />}
          <button disabled={photoError} onClick={() => input.current?.click()}>
            拍照或选择玩偶照片
          </button>
          {(photoUrl || save.profile.hasPhoto) && (
            <button onClick={() => apply(true)}>恢复默认米米</button>
          )}
        </>
      )}
      <p role="status">
        {photoError ? "此浏览器无法使用照片存储，可以用米米继续。" : message}
      </p>
    </fieldset>
  );
}
