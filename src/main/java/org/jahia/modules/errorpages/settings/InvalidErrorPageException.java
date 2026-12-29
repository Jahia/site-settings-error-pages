package org.jahia.modules.errorpages.settings;

/**
 * A change that the settings of a site cannot hold. The message is safe to show to the caller.
 */
public class InvalidErrorPageException extends Exception {

    private static final long serialVersionUID = 1L;

    public InvalidErrorPageException(String message) {
        super(message);
    }
}
