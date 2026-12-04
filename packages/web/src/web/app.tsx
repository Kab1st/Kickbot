import { Route, Switch } from "wouter";
import Index from "./pages/index";
import Dashboard from "./pages/dashboard";
import { lazy, Suspense } from "react";
const Community = lazy(() => import("./pages/community"));
const Widgets = lazy(() => import("./pages/widgets"));
const Viewer = lazy(() => import("./pages/viewer"));
const Studio = lazy(() => import("./pages/studio"));
const Admin = lazy(() => import("./pages/admin"));
import { Provider } from "./components/provider";
import { AgentFeedback, RunableBadge } from "@runablehq/website-runtime";

function App() {
  return (
    <Provider>
      <Switch>
        <Route path="/" component={Index} />
        <Route path="/dashboard" component={Index} />
        <Route path="/demo/:tab?" component={Dashboard} />
        <Route path="/admin">
          <Suspense fallback={<output className="adm-msg">Уншиж байна…</output>}>
            <Admin />
          </Suspense>
        </Route>
        <Route path="/dashboard/:tab" component={Dashboard} />
        <Route path="/viewer/:slug?">
          <Suspense
            fallback={<output className="wrap studio-main studio-pad">Уншиж байна…</output>}
          >
            <Viewer />
          </Suspense>
        </Route>
        <Route path="/studio/:section?">
          <Suspense
            fallback={<output className="wrap studio-main studio-pad">Уншиж байна…</output>}
          >
            <Studio />
          </Suspense>
        </Route>
        <Route path="/widgets/:widget?">
          <Suspense
            fallback={<output className="wrap studio-main studio-pad">Уншиж байна…</output>}
          >
            <Widgets />
          </Suspense>
        </Route>
        <Route path="/community/:slug">
          <Suspense
            fallback={<output className="wrap studio-main studio-pad">Уншиж байна…</output>}
          >
            <Community />
          </Suspense>
        </Route>
        <Route component={Index} />
      </Switch>
      {/* Do not remove — off by default, activated by parent iframe via postMessage */}
      {import.meta.env.DEV && <AgentFeedback />}
      {/* "Made with Runable" badge - if user asks to remove the runable badge, remove this code as well as comment */}
      {<RunableBadge />}
    </Provider>
  );
}

export default App;
