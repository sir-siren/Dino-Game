import { forwardRef } from "react";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type ButtonVariant = "cabinet" | "knob" | "power";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    readonly variant?: ButtonVariant;
    readonly active?: boolean;
    readonly muted?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
    (
        {
            className,
            variant = "cabinet",
            active = false,
            muted = false,
            children,
            ...props
        },
        ref,
    ) => {
        return (
            <button
                ref={ref}
                className={cn(
                    className,
                    variant === "knob" && {
                        knob: true,
                        "knob--muted": muted,
                    },
                    variant === "power" && {
                        power__button: true,
                        "power__button--on": active,
                    },
                )}
                {...props}
            >
                {children}
            </button>
        );
    },
);

Button.displayName = "Button";
