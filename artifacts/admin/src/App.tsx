import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { UserGate } from "@/components/UserGate";
import NotFound from "@/pages/not-found";
import { WidgetList } from "./pages/WidgetList";
import { CreateWidget } from "./pages/CreateWidget";
import { WidgetEditor } from "./pages/WidgetEditor";
import { UserLogin } from "./pages/UserLogin";
import { UserRegister } from "./pages/UserRegister";
import { ForgotPassword } from "./pages/ForgotPassword";
import { ResetPassword } from "./pages/ResetPassword";
import { Account } from "./pages/Account";
import { Landing } from "./pages/marketing/Landing";
import { Product } from "./pages/marketing/Product";
import { Widgets } from "./pages/marketing/Widgets";
import { Integrations } from "./pages/marketing/Integrations";
import { Docs } from "./pages/marketing/Docs";
import { Pricing } from "./pages/marketing/Pricing";
import { Customers } from "./pages/marketing/Customers";

const queryClient = new QueryClient();

// The admin widget-management app sits behind the end-user session (UserGate).
// It renders for any route not claimed by the public marketing / auth pages
// below.
function AdminApp() {
  return (
    <UserGate>
      <Switch>
        <Route path="/dashboard" component={WidgetList} />
        <Route path="/create" component={CreateWidget} />
        <Route path="/widgets/:id" component={WidgetEditor} />
        <Route component={NotFound} />
      </Switch>
    </UserGate>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL?.replace(/\/$/, "")}>
          <Switch>
            {/* Public marketing pages */}
            <Route path="/" component={Landing} />
            <Route path="/product" component={Product} />
            <Route path="/widgets" component={Widgets} />
            <Route path="/integrations" component={Integrations} />
            <Route path="/docs" component={Docs} />
            <Route path="/pricing" component={Pricing} />
            <Route path="/customers" component={Customers} />
            {/* End-user auth pages live OUTSIDE UserGate so they are reachable
                without a session. */}
            <Route path="/login" component={UserLogin} />
            <Route path="/register" component={UserRegister} />
            <Route path="/forgot-password" component={ForgotPassword} />
            <Route path="/reset-password" component={ResetPassword} />
            <Route path="/account" component={Account} />
            {/* Gated widget-management app (dashboard + editor). */}
            <Route component={AdminApp} />
          </Switch>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
