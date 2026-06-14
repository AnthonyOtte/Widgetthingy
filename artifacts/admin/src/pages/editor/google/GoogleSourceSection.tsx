import { useState } from "react";
import {
  useGetGooglePlace,
  useSearchGooglePlaces,
  useConnectGooglePlace,
  useDisconnectGooglePlace,
  getGetGooglePlaceQueryKey,
  getSearchGooglePlacesQueryKey,
  getFetchWidgetReviewsQueryKey,
  getGetWidgetQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Star, MapPin, Trash2, ExternalLink, Loader2 } from "lucide-react";
import { SectionTitle } from "./controls";

export function GoogleSourceSection({ widgetId }: { widgetId: string }) {
  const qc = useQueryClient();
  const { data: place } = useGetGooglePlace(widgetId, { query: { enabled: !!widgetId, retry: false, queryKey: getGetGooglePlaceQueryKey(widgetId) } });

  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");

  const { data: results = [], isFetching, isError } = useSearchGooglePlaces(
    { q: submitted },
    { query: { enabled: submitted.trim().length > 1, retry: false, queryKey: getSearchGooglePlacesQueryKey({ q: submitted }) } }
  );

  const connect = useConnectGooglePlace();
  const disconnect = useDisconnectGooglePlace();

  const refresh = () => {
    qc.invalidateQueries({ queryKey: getGetGooglePlaceQueryKey(widgetId) });
    qc.invalidateQueries({ queryKey: getFetchWidgetReviewsQueryKey(widgetId) });
    qc.invalidateQueries({ queryKey: getGetWidgetQueryKey(widgetId) });
  };

  const handleSearch = () => setSubmitted(query.trim());

  const handleConnect = (placeId: string) => {
    connect.mutate(
      { id: widgetId, data: { placeId } },
      {
        onSuccess: () => {
          refresh();
          setQuery("");
          setSubmitted("");
        },
      }
    );
  };

  const handleDisconnect = () => {
    if (!confirm("Disconnect this place? The widget will stop showing its reviews.")) return;
    disconnect.mutate({ id: widgetId }, { onSuccess: refresh });
  };

  return (
    <div className="space-y-6">
      <div>
        <SectionTitle>Google Business</SectionTitle>
        {place ? (
          <div className="p-4 rounded-lg border border-border bg-card space-y-3">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <MapPin className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-foreground truncate">{place.name}</div>
                {place.address && <div className="text-sm text-muted-foreground truncate">{place.address}</div>}
                <div className="flex items-center gap-1.5 mt-1 text-xs text-muted-foreground">
                  {place.rating != null && (
                    <span className="flex items-center gap-1 font-medium text-foreground">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {place.rating.toFixed(1)}
                    </span>
                  )}
                  {place.userRatingsTotal != null && <span>· {place.userRatingsTotal.toLocaleString()} reviews</span>}
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              {place.googleMapsUri && (
                <Button variant="outline" size="sm" asChild>
                  <a href={place.googleMapsUri} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="mr-1.5 h-3.5 w-3.5" /> View on Google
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
            <p className="text-sm text-muted-foreground">Search for your business to display its Google reviews.</p>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  className="pl-9"
                  placeholder="e.g., Googleplex Mountain View"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                  autoFocus
                />
              </div>
              <Button onClick={handleSearch} disabled={query.trim().length < 2}>Search</Button>
            </div>

            {isFetching && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
                <Loader2 className="h-4 w-4 animate-spin" /> Searching…
              </div>
            )}
            {isError && <p className="text-sm text-destructive">Search failed. Please try again.</p>}

            {!isFetching && submitted.trim().length > 1 && results.length === 0 && !isError && (
              <p className="text-sm text-muted-foreground py-2">No places found for "{submitted}".</p>
            )}

            {results.length > 0 && (
              <div className="space-y-2">
                {results.map((r) => (
                  <div key={r.placeId} className="flex items-center gap-3 p-3 rounded-lg border border-border bg-card">
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-foreground text-sm truncate">{r.name}</div>
                      {r.address && <div className="text-xs text-muted-foreground truncate">{r.address}</div>}
                      <div className="flex items-center gap-1.5 mt-0.5 text-xs text-muted-foreground">
                        {r.rating != null && (
                          <span className="flex items-center gap-1">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {r.rating.toFixed(1)}
                          </span>
                        )}
                        {r.userRatingsTotal != null && <span>· {r.userRatingsTotal.toLocaleString()} reviews</span>}
                      </div>
                    </div>
                    <Button size="sm" onClick={() => handleConnect(r.placeId)} disabled={connect.isPending}>
                      {connect.isPending ? "Connecting…" : "Connect"}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
