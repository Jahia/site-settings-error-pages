package org.jahia.modules.errorpages.graphql;

import graphql.annotations.annotationTypes.GraphQLDescription;
import graphql.annotations.annotationTypes.GraphQLField;
import graphql.annotations.annotationTypes.GraphQLName;
import graphql.annotations.annotationTypes.GraphQLNonNull;
import java.util.List;
import java.util.Locale;
import javax.jcr.RepositoryException;
import org.apache.commons.lang.StringUtils;
import org.jahia.api.Constants;
import org.jahia.modules.errorpages.service.ErrorPageServiceImpl;
import org.jahia.modules.errorpages.settings.ErrorPageSettingsManager;
import org.jahia.modules.graphql.provider.dxm.DataFetchingException;
import org.jahia.services.content.JCRSessionFactory;
import org.jahia.services.content.JCRSessionWrapper;
import org.jahia.utils.LanguageCodeConverters;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@GraphQLName("SiteErrorPagesQuery")
@GraphQLDescription("Queries of the error pages of a site")
public class SiteErrorPagesQuery {

    private static final Logger LOGGER = LoggerFactory.getLogger(SiteErrorPagesQuery.class);

    private final ErrorPageSettingsManager manager;

    public SiteErrorPagesQuery() {
        this(new ErrorPageSettingsManager(ErrorPageServiceImpl.getInstance()));
    }

    SiteErrorPagesQuery(ErrorPageSettingsManager manager) {
        this.manager = manager;
    }

    @GraphQLField
    @GraphQLName("pages")
    @GraphQLDescription("The page of each HTTP status. The caller must have access to the administration of the site")
    public List<GqlSiteErrorPage> getPages(
            @GraphQLName("siteKey") @GraphQLNonNull @GraphQLDescription("The key of the site") String siteKey,
            @GraphQLName("language") @GraphQLDescription("The language of the page titles") String language) {
        try {
            JCRSessionWrapper session = editSession(language);
            String sitePath = SiteErrorPagesAccess.checkSite(session, siteKey, SiteErrorPagesAccess.ADMINISTRATION);
            return GqlSiteErrorPage.listOf(manager.read(session, sitePath));
        } catch (RepositoryException e) {
            LOGGER.error("Cannot read the error pages of the site {}", siteKey, e);
            throw new DataFetchingException("The error pages cannot be read");
        }
    }

    static JCRSessionWrapper editSession(String language) throws RepositoryException {
        Locale locale = StringUtils.isBlank(language) ? null : LanguageCodeConverters.languageCodeToLocale(language);
        return JCRSessionFactory.getInstance().getCurrentUserSession(Constants.EDIT_WORKSPACE, locale);
    }
}
