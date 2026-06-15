import { useState } from "react";
import {
  useGetLinkedinCompany,
  useConnectLinkedinCompany,
  useDisconnectLinkedinCompany,
  getGetLinkedinCompanyQueryKey,
  getFetchWidgetLinkedinPostsQueryKey,
  getGetWidgetQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Linkedin, Trash2, ExternalLink, Loader2, Users } from "lucide-react";
import { SectionTitle } from "../google/controls";

export function LinkedinSourceSection({ widgetId }: { widgetId: string }) {
  const qc = useQueryClient();
  const { data: company } = useGetLinkedinCompany(widgetId, {
    query: { enabled: !!widgetId, retry: false, queryKey: getGetLinkedinCompanyQueryKey(widgetId) },
  });

  const [url, setUrl] = useState("");

  const connect = useConnectLinkedinCompany();
  const disconnect = useDisconnectLinkedinCompany();

  const refresh = () => {
    qc.invalidateQueries({ queryKey: getGetLinkedinCompanyQueryKey(widgetId) });
    qc.invalidateQueries({ queryKey: getFetchWidgetLinkedinPostsQueryKey(widgetId) });
    qc.invalidateQueries({ queryKey: getGetWidgetQueryKey(widgetId) });
  };

  const handleConnect = () => {
    const profileUrl = url.trim();
    if (!profileUrl) return;
    connect.mutate(
      { id: widgetId, data: { profileUrl } },
      {
        onSuccess: () => {
          refresh();
          setUrl("");
        },
      }
    );
  };

  const handleDisconnect = () => {
    if (!confirm("Disconnect this LinkedIn profile? The widget will stop showing its posts.")) return;
    disconnect.mutate({ id: widgetId }, { onSuccess: refresh });
  };

  return (
    <div className="space-y-6">
      <div>
        <SectionTitle>LinkedIn Profile</SectionTitle>
        {company ? (
          <div className="p-4 rounded-lg border border-border bg-card space-y-3">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-[#0a66c2]/10 flex items-center justify-center overflow-hidden">
                {company.logoUrl ? (
                  <img src={company.logoUrl} alt="" className="w-full h-full object-cover" />
                ) : (
                  <Linkedin className="h-5 w-5 text-[#0a66c2]" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-foreground truncate">{company.name}</div>
                {company.tagline && <div className="text-sm text-muted-foreground truncate">{company.tagline}</div>}
                {company.followerCount != null && (
                  <div className="flex items-center gap-1.5 mt-1 text-xs text-muted-foreground">
                    <Users className="h-3.5 w-3.5" /> {company.followerCount.toLocaleString()} followers
                  </div>
                )}
              </div>
            </div>
            <div className="flex gap-2">
              {(company.profileLink || company.profileUrl) && (
                <Button variant="outline" size="sm" asChild>
                  <a href={company.profileLink || company.profileUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="mr-1.5 h-3.5 w-3.5" /> View on LinkedIn
                  </a>
                </Button>
              )}
              <Button variant="outline" size="sm" className="text-destructive hover:text-destructive" onClick={handleDisconnect} disabled={disconnect.isPending}>
                <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Disconnect
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Paste a public LinkedIn company or profile URL to display its latest posts.</p>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Linkedin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  className="pl-9"
                  placeholder="https://www.linkedin.com/company/your-company"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleConnect()}
                  autoFocus
                />
              </div>
              <Button onClick={handleConnect} disabled={url.trim().length < 4 || connect.isPending}>
                {connect.isPending ? <><Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> Fetching…</> : "Connect"}
              </Button>
            </div>
            {connect.isPending && (
              <p className="text-xs text-muted-foreground">Fetching posts from LinkedIn — this can take up to a minute.</p>
            )}
            {connect.isError && (
              <p className="text-sm text-destructive">
                Could not connect. Make sure the URL is a public LinkedIn page and the Apify token is configured.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
