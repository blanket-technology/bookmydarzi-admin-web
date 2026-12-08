// Initials avatar - no profile-photo URL exists anywhere in the chat/support
// data model (confirmed: chatService/supportService never return one), so
// this renders a stable colour + initials from the name instead of a
// generic icon-in-a-circle, matching the "real person" feel of a photo
// avatar without fabricating image data that isn't there.
const PALETTE = [
  "bg-teal-100 text-teal-700",
  "bg-indigo-100 text-indigo-700",
  "bg-amber-100 text-amber-700",
  "bg-rose-100 text-rose-700",
  "bg-violet-100 text-violet-700",
  "bg-blue-100 text-blue-700",
  "bg-emerald-100 text-emerald-700",
];

function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

function initialsOf(name) {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const SIZES = {
  sm: "w-8 h-8 text-xs",
  md: "w-10 h-10 text-sm",
  lg: "w-12 h-12 text-base",
};

/**
 * Avatar - initials-based circular avatar with a stable per-name colour.
 *
 * Props:
 *   name     {string}  display name used for initials + colour hash
 *   size     {"sm"|"md"|"lg"}  default "md"
 *   online   {boolean} shows a small green status dot, bottom-right
 */
export default function Avatar({ name, size = "md", online }) {
  const colorClass = PALETTE[hashString(name || "?") % PALETTE.length];
  return (
    <div className="relative shrink-0">
      <div
        className={`${SIZES[size]} ${colorClass} rounded-full flex items-center justify-center font-bold`}
      >
        {initialsOf(name)}
      </div>
      {online && (
        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white" />
      )}
    </div>
  );
}
