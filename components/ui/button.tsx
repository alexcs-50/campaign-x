import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
const styles = cva("btn", {
  variants: { variant: { primary: "primary", secondary: "secondary" } },
  defaultVariants: { variant: "primary" },
});
export function Button({
  asChild = false,
  variant,
  ...props
}: React.ComponentProps<"button"> & {
  asChild?: boolean;
  variant?: "primary" | "secondary";
}) {
  const Tag = asChild ? Slot : "button";
  return <Tag className={styles({ variant })} {...props} />;
}
