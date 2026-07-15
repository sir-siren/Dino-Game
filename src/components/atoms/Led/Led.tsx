import { cn } from "@/lib/cn";

export interface LedProps {
    readonly active?: boolean;
    readonly className?: string;
}

export const Led = ({ active = false, className }: LedProps) => {
    return (
        <i
            className={cn("power__led", active && "power__led--on", className)}
            aria-hidden="true"
        />
    );
};
