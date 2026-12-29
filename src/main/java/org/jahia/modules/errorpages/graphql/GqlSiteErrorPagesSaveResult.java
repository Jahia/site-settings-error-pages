package org.jahia.modules.errorpages.graphql;

import graphql.annotations.annotationTypes.GraphQLDescription;
import graphql.annotations.annotationTypes.GraphQLField;
import graphql.annotations.annotationTypes.GraphQLName;
import graphql.annotations.annotationTypes.GraphQLNonNull;
import java.util.List;

@GraphQLName("SiteErrorPagesSaveResult")
@GraphQLDescription("The error pages after a save")
public class GqlSiteErrorPagesSaveResult {

    private final boolean published;
    private final List<GqlSiteErrorPage> pages;

    public GqlSiteErrorPagesSaveResult(boolean published, List<GqlSiteErrorPage> pages) {
        this.published = published;
        this.pages = List.copyOf(pages);
    }

    @GraphQLField
    @GraphQLNonNull
    @GraphQLName("published")
    @GraphQLDescription("Whether live now shows the saved error pages. When false, the changes are saved but not published")
    public boolean isPublished() {
        return published;
    }

    @GraphQLField
    @GraphQLName("pages")
    @GraphQLDescription("The page of each HTTP status")
    public List<GqlSiteErrorPage> getPages() {
        return pages;
    }
}
