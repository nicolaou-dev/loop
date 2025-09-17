import React, { useState } from "react";
import { usePageContext } from "vike-react/usePageContext";
import { createConnectAccountLink } from "@/api/connect-account";

export default function Refresh() {
  const pageContext = usePageContext();
  const connectedAccountId = pageContext.routeParams?.["id"];
  const shopSlug = pageContext.routeParams?.["shop-slug"];
  const [accountLinkCreatePending, setAccountLinkCreatePending] = useState(false);
  const [error, setError] = useState(false);

  React.useEffect(() => {
    if (connectedAccountId && shopSlug) {
      setAccountLinkCreatePending(true);

      const createLink = async () => {
        try {
          const returnUrl = `${window.location.origin}/${shopSlug}/return/${connectedAccountId}`;
          const refreshUrl = `${window.location.origin}/${shopSlug}/refresh/${connectedAccountId}`;
          const url = await createConnectAccountLink(connectedAccountId, returnUrl, refreshUrl, undefined, shopSlug);
          window.location.href = url;
        } catch (err) {
          console.error("Failed to create account link:", err);
          setError(true);
          setAccountLinkCreatePending(false);
        }
      };

      createLink();
    }
  }, [connectedAccountId, shopSlug]);

  return (
    <div className="container">
      <div className="banner">
        <h2>Loopmart</h2>
      </div>
      <div className="content">
        <h2>Add information to start accepting money</h2>
        <p>
          Loopmart is the world's leading air travel platform: join our team of pilots to help people travel faster.
        </p>
        {error && <p className="error">Something went wrong!</p>}
      </div>
      <div className="dev-callout">
        {connectedAccountId && (
          <p>
            Your connected account ID is: <code className="bold">{connectedAccountId}</code>
          </p>
        )}
        {accountLinkCreatePending && <p>Creating a new Account Link...</p>}
      </div>
    </div>
  );
}

