package org.jahia.modules.errorpages.graphql;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyMap;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.mockStatic;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Collections;
import java.util.List;
import javax.jcr.RepositoryException;
import org.jahia.modules.errorpages.settings.ErrorPageSettingsManager;
import org.jahia.modules.errorpages.settings.InvalidErrorPageException;
import org.jahia.services.content.JCRNodeWrapper;
import org.jahia.services.content.JCRPublicationService;
import org.jahia.services.content.JCRSessionFactory;
import org.jahia.services.content.JCRSessionWrapper;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.MockedStatic;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class SiteErrorPagesApiTest {

    private static final String SITE = "/sites/acme";
    private static final List<GqlSiteErrorPageInput> CHANGES = List.of(new GqlSiteErrorPageInput("404", "page-id"));

    @Mock
    private ErrorPageSettingsManager manager;
    @Mock
    private JCRSessionFactory sessionFactory;
    @Mock
    private JCRPublicationService publicationService;
    @Mock
    private JCRSessionWrapper session;
    @Mock
    private JCRSessionWrapper liveSession;
    @Mock
    private JCRNodeWrapper site;

    private MockedStatic<JCRSessionFactory> sessionFactoryStatic;
    private MockedStatic<JCRPublicationService> publicationServiceStatic;

    @BeforeEach
    void setUp() throws RepositoryException {
        sessionFactoryStatic = mockStatic(JCRSessionFactory.class);
        sessionFactoryStatic.when(JCRSessionFactory::getInstance).thenReturn(sessionFactory);
        publicationServiceStatic = mockStatic(JCRPublicationService.class);
        publicationServiceStatic.when(JCRPublicationService::getInstance).thenReturn(publicationService);
        lenient().when(sessionFactory.getCurrentUserSession(eq("default"), any())).thenReturn(session);
        lenient().when(sessionFactory.getCurrentUserSession("live")).thenReturn(liveSession);
        lenient().when(session.nodeExists(SITE)).thenReturn(true);
        lenient().when(session.getNode(SITE)).thenReturn(site);
        lenient().when(site.isNodeType("jnt:virtualsite")).thenReturn(true);
        lenient().when(site.hasPermission("siteAdministrationAccess")).thenReturn(true);
        lenient().when(site.hasPermission("publish")).thenReturn(true);
        lenient().when(manager.read(session, SITE)).thenReturn(Collections.emptyList());
    }

    @AfterEach
    void tearDown() {
        sessionFactoryStatic.close();
        publicationServiceStatic.close();
    }

    @Test
    void saveReportsAPublicationThatReachedLive() throws Exception {
        when(manager.save(eq(session), eq(SITE), anyMap())).thenReturn("settings-id");
        when(manager.isPublished(session, liveSession, SITE)).thenReturn(true);

        assertThat(new SiteErrorPagesMutation(manager).save("acme", CHANGES, "en").isPublished()).isTrue();

        verify(publicationService).publishByMainId("settings-id");
    }

    @Test
    void saveReportsAPublicationThatFailed() throws Exception {
        when(manager.save(eq(session), eq(SITE), anyMap())).thenReturn("settings-id");
        doThrow(new RepositoryException("conflict")).when(publicationService).publishByMainId("settings-id");

        assertThat(new SiteErrorPagesMutation(manager).save("acme", CHANGES, null).isPublished()).isFalse();
    }

    @Test
    void saveReportsAPublicationThatLeftLiveUnchanged() throws Exception {
        when(manager.save(eq(session), eq(SITE), anyMap())).thenReturn("settings-id");

        assertThat(new SiteErrorPagesMutation(manager).save("acme", CHANGES, null).isPublished()).isFalse();
    }

    @Test
    void savePublishesNothingForASiteWithoutErrorPages() throws Exception {
        assertThat(new SiteErrorPagesMutation(manager).save("acme", List.of(), null).isPublished()).isTrue();

        verify(publicationService, never()).publishByMainId(any());
    }

    @Test
    void saveRefusesAUserWhoCannotPublish() throws Exception {
        when(site.hasPermission("publish")).thenReturn(false);

        assertThatThrownBy(() -> new SiteErrorPagesMutation(manager).save("acme", CHANGES, null))
                .hasMessage("Permission denied");

        verify(manager, never()).save(any(), any(), anyMap());
    }

    @Test
    void saveTellsTheCallerWhyAChangeIsRefusedButHidesRepositoryErrors() throws Exception {
        when(manager.save(eq(session), eq(SITE), anyMap()))
                .thenThrow(new InvalidErrorPageException("Unknown status"))
                .thenThrow(new RepositoryException("internal detail"));

        assertThatThrownBy(() -> new SiteErrorPagesMutation(manager).save("acme", CHANGES, null)).hasMessage("Unknown status");
        assertThatThrownBy(() -> new SiteErrorPagesMutation(manager).save("acme", CHANGES, null))
                .hasMessage("The error pages cannot be saved");
    }

    @Test
    void pagesHidesRepositoryErrorsAndRefusesOtherUsers() throws Exception {
        when(manager.read(session, SITE)).thenThrow(new RepositoryException("internal detail"));
        assertThatThrownBy(() -> new SiteErrorPagesQuery(manager).getPages("acme", null))
                .hasMessage("The error pages cannot be read");

        when(site.hasPermission("siteAdministrationAccess")).thenReturn(false);
        assertThatThrownBy(() -> new SiteErrorPagesQuery(manager).getPages("acme", null)).hasMessage("Permission denied");
    }
}
