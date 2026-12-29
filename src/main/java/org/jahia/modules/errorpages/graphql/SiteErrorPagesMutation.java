package org.jahia.modules.errorpages.graphql;

import graphql.annotations.annotationTypes.GraphQLDescription;
import graphql.annotations.annotationTypes.GraphQLField;
import graphql.annotations.annotationTypes.GraphQLName;
import graphql.annotations.annotationTypes.GraphQLNonNull;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import javax.jcr.RepositoryException;
import org.jahia.api.Constants;
import org.jahia.modules.errorpages.service.ErrorPageServiceImpl;
import org.jahia.modules.errorpages.settings.ErrorPageSettingsManager;
import org.jahia.modules.errorpages.settings.InvalidErrorPageException;
import org.jahia.modules.graphql.provider.dxm.DataFetchingException;
import org.jahia.services.content.JCRPublicationService;
import org.jahia.services.content.JCRSessionFactory;
import org.jahia.services.content.JCRSessionWrapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@GraphQLName("SiteErrorPagesMutation")
@GraphQLDescription("Mutations of the error pages of a site")
public class SiteErrorPagesMutation {

    private static final Logger LOGGER = LoggerFactory.getLogger(SiteErrorPagesMutation.class);

    private final ErrorPageSettingsManager manager;

    public SiteErrorPagesMutation() {
        this(new ErrorPageSettingsManager(ErrorPageServiceImpl.getInstance()));
    }

    SiteErrorPagesMutation(ErrorPageSettingsManager manager) {
        this.manager = manager;
    }

    @GraphQLField
    @GraphQLName("save")
    @GraphQLDescription("Saves the listed changes together, then publishes the error pages of the site. A status that is not "
            + "listed keeps its page. The caller must have access to the administration of the site and be allowed to publish it")
    public GqlSiteErrorPagesSaveResult save(
            @GraphQLName("siteKey") @GraphQLNonNull @GraphQLDescription("The key of the site") String siteKey,
            @GraphQLName("changes") @GraphQLNonNull @GraphQLDescription("The new page of each status to change") List<GqlSiteErrorPageInput> changes,
            @GraphQLName("language") @GraphQLDescription("The language of the page titles in the answer") String language) {
        try {
            JCRSessionWrapper session = SiteErrorPagesQuery.editSession(language);
            String sitePath = SiteErrorPagesAccess.checkSite(session, siteKey,
                    SiteErrorPagesAccess.ADMINISTRATION, SiteErrorPagesAccess.PUBLISH);
            String settingsNodeId = manager.save(session, sitePath, asMap(changes));
            boolean published = settingsNodeId == null || publish(session, sitePath, settingsNodeId);
            return new GqlSiteErrorPagesSaveResult(published, GqlSiteErrorPage.listOf(manager.read(session, sitePath)));
        } catch (InvalidErrorPageException e) {
            throw new DataFetchingException(e.getMessage());
        } catch (RepositoryException e) {
            LOGGER.error("Cannot save the error pages of the site {}", siteKey, e);
            throw new DataFetchingException("The error pages cannot be saved");
        }
    }

    private static Map<String, String> asMap(List<GqlSiteErrorPageInput> changes) {
        Map<String, String> pages = new LinkedHashMap<>();
        changes.forEach(change -> pages.put(change.getStatus(), change.getPageId()));
        return pages;
    }

    /**
     * Publishes the settings node and tells whether live has the result. The publication service skips
     * a node that the user cannot publish without an error, so its return is not a proof.
     */
    private boolean publish(JCRSessionWrapper session, String sitePath, String settingsNodeId) {
        try {
            JCRPublicationService.getInstance().publishByMainId(settingsNodeId);
            JCRSessionWrapper liveSession = JCRSessionFactory.getInstance().getCurrentUserSession(Constants.LIVE_WORKSPACE);
            if (manager.isPublished(session, liveSession, sitePath)) {
                return true;
            }
            LOGGER.error("The error pages of {} are saved, but live does not show them after the publication", sitePath);
        } catch (RepositoryException | RuntimeException e) {
            LOGGER.error("The error pages of {} are saved, but cannot be published", sitePath, e);
        }
        return false;
    }
}
