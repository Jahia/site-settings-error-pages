package org.jahia.modules.errorpages.settings;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import javax.jcr.AccessDeniedException;
import javax.jcr.ItemNotFoundException;
import javax.jcr.PathNotFoundException;
import javax.jcr.PropertyType;
import javax.jcr.RepositoryException;
import org.apache.commons.lang.StringUtils;
import org.jahia.api.Constants;
import org.jahia.modules.errorpages.service.ErrorPageService;
import org.jahia.services.content.JCRContentUtils;
import org.jahia.services.content.JCRNodeWrapper;
import org.jahia.services.content.JCRSessionWrapper;
import org.jahia.services.content.nodetypes.ValueImpl;

/**
 * Reads and changes the error pages of a site: one jnt:errorPage named after the status, under the
 * settings node of the site, with a weak reference to the page. The error handler reads the same nodes.
 *
 * <p>Every read and write uses the session it is given, so the permissions of that user apply.
 */
public class ErrorPageSettingsManager {

    /** The statuses that a site can map to a page, in the order of the settings screen. */
    public static final List<String> STATUSES = List.of("400", "401", "403", "404", "500");

    private static final String PAGE_TYPE = "jnt:page";

    private final ErrorPageService errorPageService;

    public ErrorPageSettingsManager(ErrorPageService errorPageService) {
        this.errorPageService = errorPageService;
    }

    /** Returns one mapping for each status, in the order of {@link #STATUSES}. */
    public List<ErrorPageMapping> read(JCRSessionWrapper session, String sitePath) throws RepositoryException {
        JCRNodeWrapper settingsNode = errorPageService.getSettingsNode(session, sitePath);
        List<ErrorPageMapping> mappings = new ArrayList<>();
        for (String status : STATUSES) {
            String pageId = targetOf(settingsNode, status);
            mappings.add(pageId == null ? ErrorPageMapping.none(status) : describe(session, status, pageId));
        }
        return mappings;
    }

    /**
     * Applies the changes and saves them together: all of them are stored, or none.
     *
     * @param changes the identifier of the page for each status to change; a blank identifier removes the mapping
     * @return the identifier of the settings node, or null when the site has none and needs none
     */
    public String save(JCRSessionWrapper session, String sitePath, Map<String, String> changes)
            throws RepositoryException, InvalidErrorPageException {
        JCRNodeWrapper settingsNode = errorPageService.getSettingsNode(session, sitePath);
        for (Map.Entry<String, String> change : changes.entrySet()) {
            checkChange(session, sitePath, settingsNode, change.getKey(), change.getValue());
        }
        try {
            for (Map.Entry<String, String> change : changes.entrySet()) {
                if (StringUtils.isBlank(change.getValue())) {
                    remove(settingsNode, change.getKey());
                } else {
                    if (settingsNode == null) {
                        settingsNode = createSettingsNode(session, sitePath);
                    }
                    map(settingsNode, change.getKey(), change.getValue());
                }
            }
            session.save();
        } catch (RepositoryException e) {
            // The session lives as long as the request: drop what it could not save
            session.refresh(false);
            throw e;
        }
        return settingsNode == null ? null : settingsNode.getIdentifier();
    }

    /** Whether live holds the same mappings as the default workspace. */
    public boolean isPublished(JCRSessionWrapper editSession, JCRSessionWrapper liveSession, String sitePath)
            throws RepositoryException {
        JCRNodeWrapper editNode = errorPageService.getSettingsNode(editSession, sitePath);
        JCRNodeWrapper liveNode = errorPageService.getSettingsNode(liveSession, sitePath);
        for (String status : STATUSES) {
            if (!Objects.equals(targetOf(editNode, status), targetOf(liveNode, status))) {
                return false;
            }
        }
        return true;
    }

    private void checkChange(JCRSessionWrapper session, String sitePath, JCRNodeWrapper settingsNode, String status,
                             String pageId) throws RepositoryException, InvalidErrorPageException {
        if (!STATUSES.contains(status)) {
            throw new InvalidErrorPageException("Unknown status. Use one of " + String.join(", ", STATUSES));
        }
        // A page that is already mapped stays valid, for example one that another administrator chose
        if (StringUtils.isBlank(pageId) || pageId.equals(targetOf(settingsNode, status))) {
            return;
        }
        JCRNodeWrapper page = findNode(session, pageId);
        if (page == null || !page.isNodeType(PAGE_TYPE) || !page.getPath().startsWith(sitePath + "/")) {
            throw new InvalidErrorPageException("The node chosen for the status " + status + " is not a page of the site");
        }
    }

    private static JCRNodeWrapper createSettingsNode(JCRSessionWrapper session, String sitePath) throws RepositoryException {
        JCRNodeWrapper site = session.getNode(sitePath);
        String name = JCRContentUtils.findAvailableNodeName(site, ErrorPageService.SETTINGS_NODE_NAME);
        return site.addNode(name, ErrorPageService.SETTINGS_NODE_CND_TYPE);
    }

    private static void map(JCRNodeWrapper settingsNode, String status, String pageId) throws RepositoryException {
        if (pageId.equals(targetOf(settingsNode, status))) {
            return;
        }
        JCRNodeWrapper errorNode = settingsNode.hasNode(status)
                ? settingsNode.getNode(status)
                : settingsNode.addNode(status, ErrorPageService.ERROR_PAGE_CND_TYPE);
        errorNode.setProperty(ErrorPageService.ERROR_PAGE_TARGET, new ValueImpl(pageId, PropertyType.WEAKREFERENCE, true));
    }

    private static void remove(JCRNodeWrapper settingsNode, String status) throws RepositoryException {
        if (settingsNode != null && settingsNode.hasNode(status)) {
            settingsNode.getNode(status).remove();
        }
    }

    private static String targetOf(JCRNodeWrapper settingsNode, String status) throws RepositoryException {
        if (settingsNode == null || !settingsNode.hasNode(status)) {
            return null;
        }
        JCRNodeWrapper errorNode = settingsNode.getNode(status);
        return errorNode.hasProperty(ErrorPageService.ERROR_PAGE_TARGET)
                ? errorNode.getProperty(ErrorPageService.ERROR_PAGE_TARGET).getString()
                : null;
    }

    private static ErrorPageMapping describe(JCRSessionWrapper session, String status, String pageId) throws RepositoryException {
        JCRNodeWrapper page = findNode(session, pageId);
        if (page == null) {
            return ErrorPageMapping.missing(status, pageId);
        }
        String title = page.hasProperty(Constants.JCR_TITLE)
                ? page.getProperty(Constants.JCR_TITLE).getString()
                : page.getDisplayableName();
        return ErrorPageMapping.of(status, pageId, title, page.getPath());
    }

    /** Returns the node, or null when it does not exist or the user cannot read it. */
    private static JCRNodeWrapper findNode(JCRSessionWrapper session, String id) throws RepositoryException {
        try {
            return session.getNodeByIdentifier(id);
        } catch (ItemNotFoundException | PathNotFoundException | AccessDeniedException e) {
            return null;
        }
    }
}
