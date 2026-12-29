package org.jahia.modules.errorpages.settings;

/**
 * The page that a site shows for one HTTP status, as the settings screen prints it.
 */
public final class ErrorPageMapping {

    private final String status;
    private final String pageId;
    private final String title;
    private final String path;

    private ErrorPageMapping(String status, String pageId, String title, String path) {
        this.status = status;
        this.pageId = pageId;
        this.title = title;
        this.path = path;
    }

    static ErrorPageMapping none(String status) {
        return new ErrorPageMapping(status, null, null, null);
    }

    static ErrorPageMapping missing(String status, String pageId) {
        return new ErrorPageMapping(status, pageId, null, null);
    }

    static ErrorPageMapping of(String status, String pageId, String title, String path) {
        return new ErrorPageMapping(status, pageId, title, path);
    }

    public String getStatus() {
        return status;
    }

    public String getPageId() {
        return pageId;
    }

    public String getTitle() {
        return title;
    }

    public String getPath() {
        return path;
    }

    /** Whether a page is mapped that no longer exists or that the user cannot read. */
    public boolean isMissing() {
        return pageId != null && path == null;
    }
}
