---
layout: layouts/dashboard.njk
templateEngineOverride: md,njk
title: "Who can be licensed as a kin caregiver"
description: "Track which jurisdictions have implemented kin-specific licensing without threshold requirements that screen kin caregivers out."
permalink: /dashboards/who-can-be-licensed-as-a-kin-caregiver/
dashboardData: kinLicensingWho.csv
tags:
  - dashboard
  - caregiver-licensing
---
Once a state has kin-specific licensing, the next question is who's allowed to use it. An aunt who is 19, or who gets by on Social Security, or who speaks Spanish at home, or who has never had a driver's license can be exactly the right person for a child. The national model standards ask whether she can meet this child's needs, and they don't ask for much else.

Some states still screen kin out before that conversation starts, with a minimum age of 21, proof of citizenship or immigration status, an English requirement, or a literacy test. These rules were written for strangers signing up to foster children they haven't met yet. For kin, they mostly decide whether a child who is already living with family gets financial support.

Some states have removed these threshold requirements for kin:

{% dashboardStateList dashboardData %}

Learn more about how to [implement kin licensing standards](/kin-standards/).
