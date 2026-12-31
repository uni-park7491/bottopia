# Bottopia Studio

This is the source of the public studio at the root of bottopia.studio. Update the modules here. Never edit the compiled files in public/boto. The npm dev and build commands run the studio bundler first. Use `npm run studio` and reload during development after edits.

- local.js contains the store tools and the film player.
- edition.js, profile.js, app.js and front10.js contain navigation, account entry points and the studio home.
- studio14.js, create.js, graph.js and agent.js contain the public editors, canvas and local editing suggestions. models.json is the options catalog. A listing does not enable paid inference.
- handoff.js shares a short-lived prompt with the authenticated member workspace when explicitly requested. No media or credentials are transferred.
- ads12.js, adfilm14.js and flight14.js contain the local ad editor and export workflow. The separate guest simulation lives in public/ads. Neither workflow buys placements or publishes campaigns.
- Studio examples illustrate the editing controls. Use cleared media for real promotions.

The asset names contain content hashes. The server returns the generated HTML document without React hydration. Cross into the member area and return via full document navigation to preserve the workspace isolation policy.
