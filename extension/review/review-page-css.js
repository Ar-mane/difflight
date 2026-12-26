/* exported REVIEW_PAGE_CSS */

// GitLab's page during a review: only the diff stays, next to Difflight's list and title bar.
// The sizes match those of review-panel-css.js.
const REVIEW_PAGE_CSS = `
html[data-difflight-review] {
  --header-height: 0px;
  --top-bar-height: 0px;
  overflow: hidden;

  .super-topbar,
  .super-sidebar-wrapper,
  .broadcast-wrapper,
  .panel-header,
  .top-bar-fixed,
  .alert-wrapper,
  .detail-page-header,
  .detail-page-description,
  .merge-request-tabs,
  .page-content-header,
  .commit-box,
  .info-well,
  .rd-app-sidebar,
  .rd-app-file-browser-toggle,
  .discussion-previous-btn,
  .discussion-next-btn,
  #js-merge-sticky-header,
  #difflight-review-button,
  diff-file:not([data-difflight-current]) {
    display: none !important;
  }

  .layout-page {
    position: fixed;
    inset: 52px 10px 10px calc(min(var(--difflight-files-width), 60vw) + 20px);
    min-height: 0;
    margin: 0 !important;
    padding: 0 !important;
  }
  .layout-page:not(:has(.panel-content)) {
    overflow: auto;
  }
  .panels-container,
  .content-panels,
  .paneled-view,
  .panel-content,
  .panel-content-inner {
    height: 100% !important;
    max-height: none !important;
    margin: 0 !important;
    border: 0 !important;
    border-radius: 0 !important;
  }
  .panels-container,
  .content-panels,
  .paneled-view {
    overflow: visible !important;
  }
  .layout-page,
  .panels-container,
  .content-panels,
  .paneled-view,
  .panel-content {
    padding: 0 !important;
    background: none !important;
    box-shadow: none !important;
  }
  .panel-content-inner,
  .layout-page:not(:has(.panel-content)) {
    border: 1px solid light-dark(#dbdad1, #2d3a34) !important;
    border-radius: 14px !important;
    background: var(--gl-background-color-default, light-dark(#fff, #18171d)) !important;
    scrollbar-width: thin;
  }
  diff-file[data-difflight-current] {
    animation: difflight-appear 0.18s ease-out;
  }
  .container-fluid,
  .container-limited {
    max-width: none !important;
  }
  .rd-app {
    --rd-app-sticky-top: 0px;
    padding-bottom: 40vh;
  }

  /* GitLab's thread counter and review button move into the title bar */
  .merge-request-sticky-header-wrapper,
  .merge-request-sticky-header,
  .merge-request-tabs-container {
    position: static !important;
    height: 0;
    min-height: 0;
    padding: 0 !important;
    border: 0 !important;
  }
  .merge-request-tabs-actions {
    position: fixed;
    top: 8px;
    right: 14px;
    flex-wrap: nowrap !important;
  }
  .panel-content .merge-request-tabs-actions {
    top: -44px;
  }
}
@keyframes difflight-appear {
  from {
    opacity: 0;
  }
}`;
