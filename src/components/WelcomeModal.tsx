import * as DialogPrimitive from "@radix-ui/react-dialog";
import founderPhoto from "@/assets/founder.jpg.asset.json";
import { Button } from "@/components/ui/button";

/**
 * Founder welcome message shown once per account over the Dashboard.
 * Dismissing it (button, Escape or outside click) is handled by the caller,
 * which records the dismissal so the Dashboard is never blocked again.
 */
export function WelcomeModal({ open, onDismiss }: { open: boolean; onDismiss: () => void }) {
  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) onDismiss();
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-foreground/45 backdrop-blur-sm data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          className="welcome-sheet fixed left-1/2 top-1/2 z-50 max-h-[88vh] w-[calc(100vw-2rem)] max-w-[380px] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-white/70 shadow-modal outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
        >
          <div className="welcome-mesh px-6 pb-6 pt-7 text-center">
            <div className="gold-ring mx-auto h-20 w-20 rounded-full p-[3px] shadow-gold">
              <div className="h-full w-full overflow-hidden rounded-full border-2 border-white">
                <img
                  src={founderPhoto.url}
                  alt="Portrait of Nelisiwe, founder of SmartBiz SA"
                  width={540}
                  height={540}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>

            <DialogPrimitive.Title className="mt-4 font-display text-2xl font-extrabold tracking-tight text-mesh-foreground">
              Hi there, welcome! 👋
            </DialogPrimitive.Title>

            <DialogPrimitive.Description
              asChild
              className="mt-3 space-y-3 text-[15px] leading-relaxed text-mesh-muted"
            >
              <div>
                <p>
                  I’m Nelisiwe, founder of SmartBiz SA. I built this app to help small businesses
                  like yours save time, stay organized, and grow with confidence.
                </p>
                <p>
                  I’m so glad you’re here—wishing you every success as you explore and build your
                  business with us!
                </p>
              </div>
            </DialogPrimitive.Description>

            <Button variant="cta" className="mt-6 w-full" onClick={onDismiss}>
              Get Started
            </Button>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
