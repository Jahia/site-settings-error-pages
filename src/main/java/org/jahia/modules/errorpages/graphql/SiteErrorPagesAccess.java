package org.jahia.modules.errorpages.graphql;

import java.util.regex.Pattern;
import javax.jcr.RepositoryException;
import org.jahia.modules.graphql.provider.dxm.DataFetchingException;
import org.jahia.services.content.JCRNodeWrapper;
import org.jahia.services.content.JCRSessionWrapper;

/**
 * The permission checks of the error pages API. They run on the session of the caller, on the node of
 * the site. A site that does not exist gets the same answer as a missing permission.
 */
final class SiteErrorPagesAccess {

    /** The permission that Jahia asks for before it shows the administration of a site. */
    static final String ADMINISTRATION = "siteAdministrationAccess";
    static final String PUBLISH = "publish";

    private static final String SITE_TYPE = "jnt:virtualsite";
    // The key becomes a part of a path and of a query
    private static final Pattern SITE_KEY = Pattern.compile("[A-Za-z0-9_][A-Za-z0-9_.-]*");

    private SiteErrorPagesAccess() {
    }

    /** Returns the path of the site when the caller holds all the permissions on it. */
    static String checkSite(JCRSessionWrapper session, String siteKey, String... permissions) throws RepositoryException {
        String sitePath = "/sites/" + siteKey;
        if (siteKey == null || !SITE_KEY.matcher(siteKey).matches() || !session.nodeExists(sitePath)) {
            throw denied();
        }
        JCRNodeWrapper site = session.getNode(sitePath);
        if (!site.isNodeType(SITE_TYPE)) {
            throw denied();
        }
        for (String permission : permissions) {
            if (!site.hasPermission(permission)) {
                throw denied();
            }
        }
        return sitePath;
    }

    private static DataFetchingException denied() {
        return new DataFetchingException("Permission denied");
    }
}
