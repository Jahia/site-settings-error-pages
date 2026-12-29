package org.jahia.modules.errorpages.graphql;

import graphql.annotations.annotationTypes.GraphQLDescription;
import graphql.annotations.annotationTypes.GraphQLField;
import graphql.annotations.annotationTypes.GraphQLName;
import graphql.annotations.annotationTypes.GraphQLTypeExtension;
import org.jahia.modules.graphql.provider.dxm.DXGraphQLProvider;

/**
 * Adds the single field {@code siteErrorPages} to the root query. It holds the operations of the module.
 */
@GraphQLTypeExtension(DXGraphQLProvider.Query.class)
public final class SiteErrorPagesQueryExtension {

    private SiteErrorPagesQueryExtension() {
    }

    @GraphQLField
    @GraphQLName("siteErrorPages")
    @GraphQLDescription("The error pages of a site")
    public static SiteErrorPagesQuery siteErrorPages() {
        return new SiteErrorPagesQuery();
    }
}
