import { useParams, Link } from "wouter";
import { useGetWidget, getGetWidgetQueryKey } from "@workspace/api-client-react";
import { Loader2, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InstagramEditor } from "./editor/InstagramEditor";
import { GoogleReviewsEditor } from "./editor/GoogleReviewsEditor";
import { LinkedinEditor } from "./editor/LinkedinEditor";
import { TiktokEditor } from "./editor/TiktokEditor";

export function WidgetEditor() {
  const { id } = useParams<{ id: string }>();
  const { data: widget, isLoading, isError } = useGetWidget(id ?? "", {
    query: { enabled: !!id, retry: false, queryKey: getGetWidgetQueryKey(id ?? "") },
  });

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isError || !widget) {
    return (
      <div className="h-screen flex flex-col items-center justify-center gap-4 bg-background text-center px-6">
        <p className="text-sm text-muted-foreground">This widget could not be found.</p>
        <Button variant="outline" asChild>
          <Link href="/dashboard"><ArrowLeft className="mr-2 h-4 w-4" /> Back to widgets</Link>
        </Button>
      </div>
    );
  }

  if (widget.type === "google_reviews") return <GoogleReviewsEditor widget={widget} />;
  if (widget.type === "linkedin") return <LinkedinEditor widget={widget} />;
  if (widget.type === "tiktok") return <TiktokEditor widget={widget} />;
  return <InstagramEditor widget={widget} />;
}
