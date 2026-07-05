import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { UserGate } from "@/components/UserGate";
import NotFound from "@/pages/not-found";
import { WidgetList } from "./pages/WidgetList";
import { WidgetEditor } from "./pages/WidgetEditor";
import { UserLogin } from "./pages/UserLogin";
import { UserRegister } from "./pages/UserRegister";
import { ForgotPassword } from "./pages/ForgotPassword";
import { ResetPassword } from "./pages/ResetPassword";
import { Account } from "./pages/Account";

const queryClient = new QueryClient();

// The admin widget-management app sits behind the existing admin session
// (AuthGate). It renders for any route not claimed by the end-user auth pages
// below.
function AdminApp() {
  return (
    <UserGate>
      <Switch>
        <Route path="/" component={WidgetList} />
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
          {/* End-user auth pages live OUTSIDE AuthGate so they are reachable
              without an admin session. */}
          <Switch>
            <Route path="/login" component={UserLogin} />
            <Route path="/register" component={UserRegister} />
            <Route path="/forgot-password" component={ForgotPassword} />
            <Route path="/reset-password" component={ResetPassword} />
            <Route path="/account" component={Account} />
            <Route component={AdminApp} />
          </Switch>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
