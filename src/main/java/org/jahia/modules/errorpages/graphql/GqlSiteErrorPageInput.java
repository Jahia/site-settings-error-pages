package org.jahia.modules.errorpages.graphql;

import graphql.annotations.annotationTypes.GraphQLDescription;
import graphql.annotations.annotationTypes.GraphQLField;
import graphql.annotations.annotationTypes.GraphQLName;
import graphql.annotations.annotationTypes.GraphQLNonNull;

// The GraphQL provider adds a prefix to the name of an input type: InputSiteErrorPage
@GraphQLName("SiteErrorPage")
@GraphQLDescription("The new page of an HTTP status")
public class GqlSiteErrorPageInput {

    private final String status;
    private final String pageId;

    public GqlSiteErrorPageInput(
            @GraphQLName("status") @GraphQLNonNull @GraphQLDescription("The HTTP status: 400, 401, 403, 404 or 500") String status,
            @GraphQLName("pageId") @GraphQLDescription("The identifier of a page of the site; null removes the page of the status") String pageId) {
        this.status = status;
        this.pageId = pageId;
    }

    @GraphQLField
    @GraphQLNonNull
    @GraphQLName("status")
    @GraphQLDescription("The HTTP status: 400, 401, 403, 404 or 500")
    public String getStatus() {
        return status;
    }

    @GraphQLField
    @GraphQLName("pageId")
    @GraphQLDescription("The identifier of a page of the site; null removes the page of the status")
    public String getPageId() {
        return pageId;
    }
}
