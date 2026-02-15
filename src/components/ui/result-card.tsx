import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface ResultCardProps {
  title: string;
  value: string | number;
  unit?: string;
  description?: string;
  variant?: "default" | "primary" | "success" | "warning";
  className?: string;
}

export function ResultCard({
  title,
  value,
  unit,
  description,
  variant = "default",
  className,
}: ResultCardProps) {
  const variantClasses = {
    default: "border-border/80 bg-card",
    primary: "border-primary/25 bg-primary/[0.06]",
    success: "border-success/25 bg-success/[0.06]",
    warning: "border-warning/25 bg-warning/[0.06]",
  };

  return (
    <Card
      className={cn(
        "rounded-xl shadow-soft transition-all duration-200",
        variantClasses[variant],
        className
      )}
    >
      <CardHeader className="pb-1.5 pt-5 px-5">
        <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="px-5 pb-5 pt-0">
        <div className="flex items-baseline gap-2 flex-wrap">
          <span className="result-value text-foreground">{value}</span>
          {unit && (
            <span className="text-sm font-medium text-muted-foreground">
              {unit}
            </span>
          )}
        </div>
        {description && (
          <p className="mt-2 text-xs text-muted-foreground leading-relaxed">{description}</p>
        )}
      </CardContent>
    </Card>
  );
}
