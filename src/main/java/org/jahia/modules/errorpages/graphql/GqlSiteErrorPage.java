package org.jahia.modules.errorpages.graphql;

import graphql.annotations.annotationTypes.GraphQLDescription;
import graphql.annotations.annotationTypes.GraphQLField;
import graphql.annotations.annotationTypes.GraphQLName;
import graphql.annotations.annotationTypes.GraphQLNonNull;
import java.util.List;
import java.util.stream.Collectors;
import org.jahia.modules.errorpages.settings.ErrorPageMapping;

@GraphQLName("SiteErrorPage")
@GraphQLDescription("The page that a site shows for an HTTP status")
public class GqlSiteErrorPage {

    private final ErrorPageMapping mapping;

    public GqlSiteErrorPage(ErrorPageMapping mapping) {
        this.mapping = mapping;
    }

    static List<GqlSiteErrorPage> listOf(List<ErrorPageMapping> mappings) {
        return mappings.stream().map(GqlSiteErrorPage::new).collect(Collectors.toList());
    }

    @GraphQLField
    @GraphQLNonNull
    @GraphQLName("status")
    @GraphQLDescription("The HTTP status: 400, 401, 403, 404 or 500")
    public String getStatus() {
        return mapping.getStatus();
    }

    @GraphQLField
    @GraphQLName("pageId")
    @GraphQLDescription("The identifier of the page, or null when the status has no page")
    public String getPageId() {
        return mapping.getPageId();
    }

    @GraphQLField
    @GraphQLName("title")
    @GraphQLDescription("The title of the page in the requested language, or its name when it has no title")
    public String getTitle() {
        return mapping.getTitle();
    }

    @GraphQLField
    @GraphQLName("path")
    @GraphQLDescription("The path of the page")
    public String getPath() {
        return mapping.getPath();
    }

    @GraphQLField
    @GraphQLNonNull
    @GraphQLName("missing")
    @GraphQLDescription("Whether the status has a page that no longer exists or that the user cannot read")
    public boolean isMissing() {
        return mapping.isMissing();
    }
}
