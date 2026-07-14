import type { ClickBreakdown } from "@/types/link";

export function BreakdownList({
  title,
  items,
}: {
  title: string;
  items: ClickBreakdown[];
}) {
  const total = items.reduce((sum, item) => sum + item.count, 0);

  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-medium text-muted-foreground">{title}</h3>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">Sem dados ainda</p>
      ) : (
        <ul className="flex flex-col gap-1">
          {items.map((item) => (
            <li
              key={item.label}
              className="flex items-center justify-between text-sm"
            >
              <span>{item.label}</span>
              <span className="text-muted-foreground">
                {item.count} ({Math.round((item.count / total) * 100)}%)
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
