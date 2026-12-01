---
layout: layouts/dashboard.njk
templateEngineOverride: md,njk
title: "Who qualifies for prevention services"
description: "Track which jurisdictions have implemented broad definitions of who qualifies for title IV-E prevention services."
permalink: /dashboards/who-qualifies-for-prevention-services/
dashboardData: preventionEligibility.csv
tags:
  - dashboard
  - prevention
---
The Family First Prevention Services Act lets states spend title IV-E dollars on services that keep children out of foster care, but only for a child who is a "candidate for foster care" and for pregnant or parenting youth already in care. Each state writes its own definition of a candidate into its five-year prevention plan, and ACF approves it.

Those definitions vary a lot. Some states only count a family that already has an open child welfare case, which means the family has to be reported and investigated before anyone can help. Other states reach families through community providers, and write in children living with kin outside foster care, children who just went home, siblings of children already in care, and babies who haven't been born yet.

Some states have written these broader definitions into their approved plans:

{% dashboardStateList dashboardData %}

Learn more about [prevention strategies](/topics/prevention/).
