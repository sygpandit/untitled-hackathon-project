import { Link } from "wouter";
import { Disc3 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-8 text-center" data-testid="page-not-found">
      <div className="space-y-6 max-w-md animate-in fade-in zoom-in duration-500">
        <div className="flex justify-center">
          <Disc3 className="w-24 h-24 text-muted-foreground opacity-20" />
        </div>
        
        <h1 className="text-6xl font-serif font-bold text-foreground">404</h1>
        
        <div className="space-y-2">
          <p className="text-xl font-serif text-foreground">Record Not Found</p>
          <p className="text-muted-foreground font-mono text-sm">
            We searched the archives, but this crate is empty. The track or page you're looking for doesn't exist.
          </p>
        </div>

        <div className="pt-6">
          <Button asChild className="gap-2" data-testid="button-home">
            <Link href="/">
              <Disc3 className="w-4 h-4" /> Back to Collection
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
