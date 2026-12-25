import Image from "next/image";

export function TeamBadge({
  name,
  pictureUrl,
  size = 24,
}: {
  name: string;
  pictureUrl: string | null;
  size?: number;
}) {
  if (!pictureUrl) {
    return (
      <span
        aria-hidden
        style={{ width: size, height: size }}
        className="inline-flex shrink-0 items-center justify-center rounded-full bg-zinc-200 text-[10px] font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
      >
        {name.slice(0, 2).toUpperCase()}
      </span>
    );
  }
  return (
    <Image
      src={pictureUrl}
      alt=""
      width={size}
      height={size}
      className="shrink-0 object-contain"
    />
  );
}
