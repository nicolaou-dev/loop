import React from "react";
import { usePageContext } from "vike-react/usePageContext";

export default function Return() {
  const pageContext = usePageContext();
  const connectedAccountId = pageContext.routeParams?.['id'];

  return (
    <div className="container">
      <div className="banner">
        <h2>Loopmart</h2>
      </div>
      <div className="content">
        <h2>Details submitted</h2>
        <p>That's everything we need for now</p>
        {connectedAccountId && (
          <div className="dev-callout">
            <p>Connected account ID: <code className="bold">{connectedAccountId}</code></p>
          </div>
        )}
      </div>
      <div className="info-callout">
        <p>
        This is a sample app for Stripe-hosted Connect onboarding. <a href="https://docs.stripe.com/connect/onboarding/quickstart?connect-onboarding-surface=hosted" target="_blank" rel="noopener noreferrer">View docs</a>
        </p>
      </div>
    </div>
  );
}