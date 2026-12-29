package org.jahia.modules.errorpages.settings;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import javax.jcr.ItemNotFoundException;
import javax.jcr.PropertyType;
import javax.jcr.RepositoryException;
import javax.jcr.Value;
import org.jahia.modules.errorpages.service.ErrorPageService;
import org.jahia.services.content.JCRNodeWrapper;
import org.jahia.services.content.JCRPropertyWrapper;
import org.jahia.services.content.JCRSessionWrapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class ErrorPageSettingsManagerTest {

    private static final String SITE = "/sites/acme";

    @Mock
    private ErrorPageService errorPageService;
    @Mock
    private JCRSessionWrapper session;
    @Mock
    private JCRNodeWrapper settingsNode;

    private ErrorPageSettingsManager manager;

    @BeforeEach
    void setUp() throws RepositoryException {
        manager = new ErrorPageSettingsManager(errorPageService);
        lenient().when(errorPageService.getSettingsNode(session, SITE)).thenReturn(settingsNode);
        lenient().when(settingsNode.getIdentifier()).thenReturn("settings-id");
        lenient().when(session.getNodeByIdentifier(anyString())).thenThrow(new ItemNotFoundException());
    }

    @Test
    void readReturnsEachStatusWithoutAPageWhenTheSiteHasNoSettings() throws Exception {
        when(errorPageService.getSettingsNode(session, SITE)).thenReturn(null);

        List<ErrorPageMapping> mappings = manager.read(session, SITE);

        assertThat(mappings).extracting(ErrorPageMapping::getStatus).containsExactly("400", "401", "403", "404", "500");
        assertThat(mappings).allMatch(mapping -> mapping.getPageId() == null && !mapping.isMissing());
    }

    @Test
    void readDescribesAMappedPageByItsTitle() throws Exception {
        JCRNodeWrapper page = page("page-id", SITE + "/home/lost");
        JCRPropertyWrapper title = property("Not here");
        when(page.hasProperty("jcr:title")).thenReturn(true);
        when(page.getProperty("jcr:title")).thenReturn(title);
        mapped(settingsNode, "404", "page-id");

        ErrorPageMapping mapping = manager.read(session, SITE).get(3);

        assertThat(mapping.getTitle()).isEqualTo("Not here");
        assertThat(mapping.getPath()).isEqualTo(SITE + "/home/lost");
        assertThat(mapping.isMissing()).isFalse();
    }

    @Test
    void readFallsBackToTheNameOfAPageWithoutATitle() throws Exception {
        JCRNodeWrapper page = page("page-id", SITE + "/home/lost");
        when(page.getDisplayableName()).thenReturn("lost");
        mapped(settingsNode, "404", "page-id");

        assertThat(manager.read(session, SITE).get(3).getTitle()).isEqualTo("lost");
    }

    @Test
    void readReportsAMappedPageThatNoLongerExists() throws Exception {
        mapped(settingsNode, "500", "gone");

        ErrorPageMapping mapping = manager.read(session, SITE).get(4);

        assertThat(mapping.isMissing()).isTrue();
        assertThat(mapping.getPageId()).isEqualTo("gone");
    }

    @Test
    void saveStoresTheTargetAsAWeakReference() throws Exception {
        page("page-id", SITE + "/home/lost");
        JCRNodeWrapper errorNode = mock(JCRNodeWrapper.class);
        when(settingsNode.addNode("404", "jnt:errorPage")).thenReturn(errorNode);

        assertThat(manager.save(session, SITE, Map.of("404", "page-id"))).isEqualTo("settings-id");

        ArgumentCaptor<Value> value = ArgumentCaptor.forClass(Value.class);
        verify(errorNode).setProperty(eq("target"), value.capture());
        assertThat(value.getValue().getType()).isEqualTo(PropertyType.WEAKREFERENCE);
        assertThat(value.getValue().getString()).isEqualTo("page-id");
        verify(session).save();
    }

    @Test
    void saveChangesTheTargetOfAnExistingMapping() throws Exception {
        page("new-id", SITE + "/home/new");
        JCRNodeWrapper errorNode = mapped(settingsNode, "404", "old-id");

        manager.save(session, SITE, Map.of("404", "new-id"));

        verify(settingsNode, never()).addNode(anyString(), anyString());
        verify(errorNode).setProperty(eq("target"), any(Value.class));
    }

    @Test
    void saveRemovesAClearedMappingAndLeavesTheOthers() throws Exception {
        JCRNodeWrapper cleared = mapped(settingsNode, "403", "a");
        JCRNodeWrapper kept = mapped(settingsNode, "404", "b");
        Map<String, String> changes = new LinkedHashMap<>();
        changes.put("403", null);

        manager.save(session, SITE, changes);

        verify(cleared).remove();
        verify(kept, never()).remove();
        verify(session).save();
    }

    @Test
    void saveKeepsAnUnchangedMappingWhosePageIsGone() throws Exception {
        JCRNodeWrapper errorNode = mapped(settingsNode, "404", "gone");

        manager.save(session, SITE, Map.of("404", "gone"));

        verify(errorNode, never()).setProperty(eq("target"), any(Value.class));
    }

    @Test
    void saveCreatesNoSettingsNodeWhenThereIsNothingToMap() throws Exception {
        when(errorPageService.getSettingsNode(session, SITE)).thenReturn(null);

        assertThat(manager.save(session, SITE, Map.of("404", ""))).isNull();

        verify(session, never()).getNode(SITE);
    }

    @Test
    void saveRefusesAnUnknownStatusBeforeAnyChange() {
        assertThatThrownBy(() -> manager.save(session, SITE, Map.of("418", "page-id")))
                .isInstanceOf(InvalidErrorPageException.class)
                .hasMessageContaining("Unknown status");
    }

    @Test
    void saveRefusesANodeThatIsNotAPageOfTheSite() throws Exception {
        page("sibling", "/sites/acme-two/home");
        JCRNodeWrapper text = page("text", SITE + "/home/text");
        when(text.isNodeType("jnt:page")).thenReturn(false);

        for (String id : List.of("sibling", "text", "unknown")) {
            assertThatThrownBy(() -> manager.save(session, SITE, Map.of("404", id)))
                    .isInstanceOf(InvalidErrorPageException.class)
                    .hasMessageContaining("not a page of the site");
        }
        verify(session, never()).save();
    }

    @Test
    void saveDropsThePendingChangesWhenTheRepositoryRefusesThem() throws Exception {
        mapped(settingsNode, "403", "a");
        org.mockito.Mockito.doThrow(new RepositoryException("locked")).when(session).save();

        assertThatThrownBy(() -> manager.save(session, SITE, Map.of("403", ""))).isInstanceOf(RepositoryException.class);

        verify(session).refresh(false);
    }

    @Test
    void isPublishedComparesTheTargetsOfBothWorkspaces() throws Exception {
        JCRSessionWrapper live = mock(JCRSessionWrapper.class);
        JCRNodeWrapper liveNode = mock(JCRNodeWrapper.class);
        when(errorPageService.getSettingsNode(live, SITE)).thenReturn(liveNode);
        mapped(settingsNode, "404", "new");
        mapped(liveNode, "404", "old");
        assertThat(manager.isPublished(session, live, SITE)).isFalse();

        mapped(liveNode, "404", "new");
        assertThat(manager.isPublished(session, live, SITE)).isTrue();
    }

    private JCRNodeWrapper page(String id, String path) throws RepositoryException {
        JCRNodeWrapper page = mock(JCRNodeWrapper.class);
        lenient().when(page.isNodeType("jnt:page")).thenReturn(true);
        lenient().when(page.getPath()).thenReturn(path);
        org.mockito.Mockito.lenient().doReturn(page).when(session).getNodeByIdentifier(id);
        return page;
    }

    private static JCRNodeWrapper mapped(JCRNodeWrapper parent, String status, String pageId) throws RepositoryException {
        JCRNodeWrapper errorNode = mock(JCRNodeWrapper.class);
        JCRPropertyWrapper target = property(pageId);
        lenient().when(errorNode.hasProperty("target")).thenReturn(true);
        lenient().when(errorNode.getProperty("target")).thenReturn(target);
        lenient().when(parent.hasNode(status)).thenReturn(true);
        lenient().when(parent.getNode(status)).thenReturn(errorNode);
        return errorNode;
    }

    private static JCRPropertyWrapper property(String value) throws RepositoryException {
        JCRPropertyWrapper property = mock(JCRPropertyWrapper.class);
        lenient().when(property.getString()).thenReturn(value);
        return property;
    }
}
