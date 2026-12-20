# Development Work Type Guide

Guidance for a work item with `work_type: development`.

## Overview

Development work produces working software. Delivery is trunk-based: one branch, one pull request, merge to main.

The branch is cut from main. The pull request is the review of that change. When the pull request is approved and its checks pass, it merges to main and the branch is deleted. That merge delivers the work.

## Products

The work item names its products in `progress.yaml` before its activities, as every work item does. For development work the products are the change in the code and the tests that hold it. Each product has `quality_criteria` a reviewer can check on the pull request.

## Release evidence

Release evidence follows whatever release-evidence standard the workspace adopts. This model records which deliverables are evidence; it defines no standard for them.
