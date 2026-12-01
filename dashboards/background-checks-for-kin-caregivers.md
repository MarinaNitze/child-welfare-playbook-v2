---
layout: layouts/dashboard.njk
templateEngineOverride: md,njk
title: "Background checks for kin caregivers"
description: "Track which jurisdictions have implemented promising practices that make background checks easier for kin caregivers to finish."
permalink: /dashboards/background-checks-for-kin-caregivers/
dashboardData: kinBackgroundChecks.csv
tags:
  - dashboard
  - background-checks
---
Federal law requires a fingerprint-based background check for every adult in a foster home, and that part isn't optional. Almost everything around it is a state choice: who pays, which household members get printed, what happens when someone's prints can't be read, and which old convictions end the conversation automatically.

Those choices decide a lot of kin placements. A great-aunt whose fingerprints have worn away with age gets sent back to "fail" twice before anyone offers her another way through.

As a result, some states have made their background checks easier to finish without making them any less thorough:

{% dashboardStateList dashboardData %}

Learn more about how to [establish clear standards for evaluating background checks](/strategies/establish-clear-standards-for-evaluating-background-checks/).
